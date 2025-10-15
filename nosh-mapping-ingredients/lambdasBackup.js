// backup-lambdas-to-s3.js
const {
  LambdaClient,
  ListFunctionsCommand,
  GetFunctionCommand,
  GetFunctionConfigurationCommand,
} = require("@aws-sdk/client-lambda");
const { S3Client, PutObjectCommand } = require("@aws-sdk/client-s3");
const https = require("https");
const { Readable } = require("stream");

const REGION = "ap-south-1"; // change your region
const BUCKET_NAME = "noshlambdasbackup"; // change to your S3 bucket name

const lambda = new LambdaClient({
  region: REGION,
  credentials: {
    accessKeyId: "",
    secretAccessKey: "",
  },
});

const s3 = new S3Client({
  region: REGION,
  credentials: {
    accessKeyId: "",
    secretAccessKey: "",
  },
});

const dns = require("dns");
dns.setDefaultResultOrder("ipv4first");

// Helper: stream Lambda code zip to S3
// Helper: download Lambda code and upload to S3
async function uploadFromUrlToS3(url, bucket, key) {
  return new Promise((resolve, reject) => {
    https
      .get(url, (res) => {
        if (res.statusCode !== 200) {
          reject(
            new Error(`Failed to download ${url} (status: ${res.statusCode})`)
          );
          return;
        }

        const chunks = [];
        res.on("data", (chunk) => chunks.push(chunk));
        res.on("end", async () => {
          try {
            const buffer = Buffer.concat(chunks);
            await s3.send(
              new PutObjectCommand({
                Bucket: bucket,
                Key: key,
                Body: buffer,
              })
            );
            resolve();
          } catch (err) {
            reject(err);
          }
        });
      })
      .on("error", reject);
  });
}

async function backupLambda(lambdaName, attempt = 1) {
  try {
    console.log(`🔹 Backing up Lambda: ${lambdaName}`);

    // 1. Save config JSON
    const config = await lambda.send(
      new GetFunctionConfigurationCommand({ FunctionName: lambdaName })
    );
    await s3.send(
      new PutObjectCommand({
        Bucket: BUCKET_NAME,
        Key: `${lambdaName}/${lambdaName}-config.json`,
        Body: JSON.stringify(config, null, 2),
        ContentType: "application/json",
      })
    );

    // 2. Save code ZIP
    const funcData = await lambda.send(
      new GetFunctionCommand({ FunctionName: lambdaName })
    );
    const codeUrl = funcData.Code.Location;

    await uploadFromUrlToS3(
      codeUrl,
      BUCKET_NAME,
      `${lambdaName}/${lambdaName}-code.zip`
    );

    console.log(`✅ ${lambdaName} backed up to S3`);
  } catch (err) {
    console.error(
      `❌ Error backing up ${lambdaName} (attempt ${attempt}):`,
      err.message
    );
    if (attempt < 3) {
      console.log(`🔄 Retrying ${lambdaName}...`);
      await backupLambda(lambdaName, attempt + 1);
    }
  }
}


async function main() {
  let marker = undefined;
  let allFunctions = [];

  do {
    const list = await lambda.send(
      new ListFunctionsCommand({
        Marker: marker,
        MaxItems: 50, // AWS max page size
      })
    );

    allFunctions = allFunctions.concat(list.Functions || []);
    marker = list.NextMarker; // if more pages, AWS gives this
  } while (marker);

  console.log(`Found ${allFunctions.length} Lambda functions`);

  for (const func of allFunctions) {
    await backupLambda(func.FunctionName);
  }

  console.log("🎉 All Lambda backups uploaded to S3!");
}

main().catch((err) => {
  console.error("❌ Error:", err);
});
