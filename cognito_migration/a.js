#!/usr/bin/env node
const fs = require("fs");
const path = require("path");
const dotenv = require("dotenv");
const axios = require("axios");
const {
  CognitoIdentityProviderClient,
  ListUsersCommand,
  CreateUserImportJobCommand,
  StartUserImportJobCommand,
  DescribeUserImportJobCommand,
  GetCSVHeaderCommand,
} = require("@aws-sdk/client-cognito-identity-provider");
const { fromIni } = require("@aws-sdk/credential-providers");
const { stringify } = require("csv-stringify");
const stream = require("stream");
const { promisify } = require("util");

const pipeline = promisify(stream.pipeline);

dotenv.config({ path: path.join(__dirname, ".env") });

const {
  OLD_AWS_PROFILE,
  OLD_REGION,
  OLD_USER_POOL_ID,
  NEW_AWS_PROFILE,
  NEW_REGION,
  NEW_USER_POOL_ID,
  USE_TEMP_PASSWORD = "true",
  TEMP_PASSWORD_DEFAULT = "Password@1234",
  EXPORT_JSON = "users_export.json",
  IMPORT_CSV = "cognito_import.csv",
} = process.env;

const useTempPassword = (USE_TEMP_PASSWORD || "true").toLowerCase() === "true";

const oldCognitoClient = new CognitoIdentityProviderClient({
  region: OLD_REGION,
  ...(OLD_AWS_PROFILE
    ? { credentials: fromIni({ profile: OLD_AWS_PROFILE }) }
    : {}),
});

const newCognitoClient = new CognitoIdentityProviderClient({
  region: NEW_REGION,
  ...(NEW_AWS_PROFILE
    ? { credentials: fromIni({ profile: NEW_AWS_PROFILE }) }
    : {}),
});

// ---------- Step 1: Export users ----------
async function exportUsers() {
  console.log("Exporting users from pool:", OLD_USER_POOL_ID);
  let paginationToken;
  const allUsers = [];

  while (true) {
    const cmd = new ListUsersCommand({
      UserPoolId: OLD_USER_POOL_ID,
      Limit: 60,
      PaginationToken: paginationToken,
    });
    const resp = await oldCognitoClient.send(cmd);
    const users = resp.Users || [];
    allUsers.push(...users);
    console.log("Fetched", users.length, "users (total:", allUsers.length, ")");

    paginationToken = resp.PaginationToken;
    if (!paginationToken) break;
  }

  fs.writeFileSync(EXPORT_JSON, JSON.stringify(allUsers, null, 2), {
    mode: 0o600,
  });
  console.log(`Exported ${allUsers.length} users to ${EXPORT_JSON}`);
  return allUsers;
}

function getAttr(attrs = [], name) {
  const a = attrs.find((x) => x.Name === name);
  return a ? a.Value : "";
}

// ---------- Step 2: Transform to CSV ----------
async function getExpectedHeaders() {
  const resp = await newCognitoClient.send(
    new GetCSVHeaderCommand({ UserPoolId: NEW_USER_POOL_ID })
  );
  console.log("Expected CSV Header from Cognito:", resp.CSVHeader);
  return resp.CSVHeader;
}

// 2) Transform JSON to Cognito import CSV
async function transformToCsv(users) {
  console.log("Transforming to CSV:", IMPORT_CSV);

  // Get exact headers from Cognito
  const columns = await getExpectedHeaders();

  const outputStream = fs.createWriteStream(IMPORT_CSV, { mode: 0o600 });
  const stringifier = stringify({ header: true, columns });

  // stream rows
  for (const u of users) {
    const attrs = u.Attributes || [];
    const row = {};

    // Build row dynamically to match Cognito headers
    for (const header of columns) {
      switch (header) {
        case "cognito:username":
          row[header] = u.Username; // must use cognito:username
          break;
        case "email":
          row[header] = getAttr(attrs, "email") || "";
          break;
        case "email_verified":
          row[header] = getAttr(attrs, "email_verified") || "false";
          break;
        case "phone_number":
          row[header] = getAttr(attrs, "phone_number") || "";
          break;
        case "phone_number_verified":
          row[header] = getAttr(attrs, "phone_number_verified") || "false";
          break;
        case "name":
        case "given_name":
        case "family_name":
        case "middle_name":
        case "nickname":
          row[header] = getAttr(attrs, header) || "";
          break;
        case "password":
          if (useTempPassword) row[header] = TEMP_PASSWORD_DEFAULT;
          break;
        default:
          // for optional or custom attributes
          row[header] = getAttr(attrs, header) || "";
          break;
      }
    }

    stringifier.write(row);
  }

  stringifier.end();
  await pipeline(stringifier, outputStream);
  console.log("Wrote CSV file:", IMPORT_CSV);
  return IMPORT_CSV;
}

// ---------- Step 3: Upload to Cognito PreSignedUrl ----------
async function uploadToPresignedUrl(preSignedUrl, filePath) {
  console.log("Uploading CSV to Cognito import URL...");
  const fileData = fs.readFileSync(filePath);

  await axios.put(preSignedUrl, fileData, {
    headers: {
      "Content-Type": "text/csv",
      "x-amz-server-side-encryption": "aws:kms",
    },
  });

  console.log("Upload complete (Cognito now has the file)");
}

// download failure report
async function downloadFailureReport(url, filePath) {
  try {
    const response = await axios.get(url, {
      responseType: "arraybuffer",
      headers: {
        Accept: "text/csv",
      },
    });

    fs.writeFileSync(filePath, response.data);
    console.log("Failure report downloaded:", filePath);
  } catch (error) {
    console.error(
      "Error downloading report:",
      error.response?.status,
      error.response?.statusText
    );
    console.error(error.message);
  }
}

// ---------- Step 4: Create + Start Import Job ----------
async function createAndStartImport(filePath) {
  console.log("Creating user import job for pool:", NEW_USER_POOL_ID);

  const createResp = await newCognitoClient.send(
    new CreateUserImportJobCommand({
      UserPoolId: NEW_USER_POOL_ID,
      JobName: `bulk-import-${Date.now()}`,
      CloudWatchLogsRoleArn:
        "arn:aws:iam::257394473700:role/CognitoUserImportLogsRole",
    })
  );

  const job = createResp.UserImportJob;
  console.log("Job created:", job.JobId);

  // upload CSV to Cognito's presigned url
  await uploadToPresignedUrl(job.PreSignedUrl, filePath);

  // start job
  const startResp = await newCognitoClient.send(
    new StartUserImportJobCommand({
      UserPoolId: NEW_USER_POOL_ID,
      JobId: job.JobId,
    })
  );
  console.log("Started job:", startResp.UserImportJob.JobId);

  return job.JobId;
}

async function pollImportJob(jobId) {
  console.log("Polling import job:", jobId);
  while (true) {
    const desc = await newCognitoClient.send(
      new DescribeUserImportJobCommand({
        UserPoolId: NEW_USER_POOL_ID,
        JobId: jobId,
      })
    );
    const job = desc.UserImportJob;
    const status = job.Status;
    console.log(
      "Status:",
      status,
      "| Created:",
      job.CreationDate,
      "| Processed:",
      job.ImportedUsersCount,
      "Failed:",
      job.FailedUsersCount
    );
    if (["Succeeded", "Failed", "Stopped", "Expired"].includes(status)) {
      if (job.FailedUsersCount > 0 && job.FailedUsersSummary) {
        console.log(
          "There are failed rows. Check the failure file in the S3 location printed by DescribeUserImportJob."
        );
      }
      return job;
    }
    await new Promise((r) => setTimeout(r, 15000));
  }
}

async function main() {
  try {
    // 1) export
    const allusers = await exportUsers();

    // 2) transform
    await transformToCsv(allusers);

    // 3) upload to S3
    const jobId = await createAndStartImport(IMPORT_CSV);
    console.log("Import Job started with JobId:", jobId);

    // 6) poll job
    const finalJob = await pollImportJob(jobId);
    if (finalJob.FailureReport) {
      const failureReportPath = path.join(__dirname, "failure-report.csv");
      await downloadFailureReport(finalJob.FailureReport, failureReportPath);
    }
    console.log("Final job state:", JSON.stringify(finalJob, null, 2));
    console.log(
      "If there are failed rows, download failure report from the S3 failure file location shown in the job details."
    );
  } catch (err) {
    console.error("Error:", err);
    process.exit(1);
  }
}

main().catch((err) => {
  console.error("Error:", err);
  process.exit(1);
});
