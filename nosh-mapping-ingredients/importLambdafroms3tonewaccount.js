const {
  S3Client,
  ListObjectsV2Command,
  GetObjectCommand,
} = require("@aws-sdk/client-s3");
const {
  LambdaClient,
  CreateFunctionCommand,
  UpdateFunctionCodeCommand,
} = require("@aws-sdk/client-lambda");
const { pipeline } = require("stream");
const { promisify } = require("util");
const fs = require("fs");
const path = require("path");
const os = require("os");

const pipe = promisify(pipeline);

const REGION = "ap-south-1";

// 🔹 Account A (source S3 bucket)
const SOURCE_BUCKET = "noshlambdasbackup";

// 🔹 Account B (where Lambdas will be created)
const lambdaClient = new LambdaClient({
  region: REGION,
  credentials: {
    accessKeyId: "",
    secretAccessKey: "",
  },
});
const s3Client = new S3Client({
  region: REGION,
  credentials: {
    accessKeyId: "",
    secretAccessKey: "",
  },
});

// 🔹 IAM Role for Lambdas in Account B
const ACCOUNT_B_ROLE =
  "arn:aws:iam::257394473700:role/noshlambdasexecutionrole";

// Download file from S3 → local /tmp
async function downloadFile(key, dest) {
  try {
    const data = await s3Client.send(
      new GetObjectCommand({ Bucket: SOURCE_BUCKET, Key: key })
    );
    await pipe(data.Body, fs.createWriteStream(dest));
    return true;
  } catch (err) {
    if (err.name === "NoSuchKey") {
      console.warn(`⚠️ File not found in S3, skipping: ${key}`);
      return false; // indicate file not found
    } else {
      throw err; // re-throw other errors
    }
  }
}

function getSupportedRuntime(runtime) {
  const mapping = {
    "nodejs12.x": "nodejs18.x", // replace Node 12 with 18
    "nodejs14.x": "nodejs18.x", // optional: upgrade 14 if needed
  };
  return mapping[runtime] || runtime; // use original if supported
}

async function importLambda(baseName, prefix = "") {
  const configKey = `${prefix}${baseName}-config.json`;
  const zipKey = `${prefix}${baseName}-code.zip`;

  const configPath = path.join(os.tmpdir(), `${baseName}.json`);
  const zipPath = path.join(os.tmpdir(), `${baseName}.zip`);

  console.log(`⬇️ Downloading ${configKey} and ${zipKey}...`);

  const configExists = await downloadFile(configKey, configPath);
  const zipExists = await downloadFile(zipKey, zipPath);

  if (!configExists || !zipExists) {
    console.log(`⚠️ Skipping Lambda ${baseName} due to missing file(s)`);
    return;
  }

  const config = JSON.parse(await fs.promises.readFile(configPath, "utf8"));

  // Always override Role and ensure supported runtime
  config.Role = ACCOUNT_B_ROLE;
  config.Runtime = getSupportedRuntime(config.Runtime);

  try {
    await lambdaClient.send(
      new CreateFunctionCommand({
        FunctionName: baseName,
        Role: config.Role,
        Runtime: config.Runtime,
        Handler: config.Handler,
        Code: { S3Bucket: SOURCE_BUCKET, S3Key: zipKey },
        Environment: config.Environment,
        Timeout: config.Timeout,
        MemorySize: config.MemorySize,
        Publish: true,
      })
    );
    console.log(`✅ Created Lambda: ${baseName}`);
  } catch (err) {
    if (err.name === "ResourceConflictException") {
      console.log(`ℹ️ ${baseName} exists, updating code...`);
      await lambdaClient.send(
        new UpdateFunctionCodeCommand({
          FunctionName: baseName,
          S3Bucket: SOURCE_BUCKET,
          S3Key: zipKey,
          Publish: true,
        })
      );
      console.log(`🔄 Updated Lambda: ${baseName}`);
    } else {
      console.error(`❌ Error for ${baseName}:`, err);
    }
  }
}

async function main() {
  const listResp = await s3Client.send(
    new ListObjectsV2Command({ Bucket: SOURCE_BUCKET })
  );

  const jsonFiles =
    listResp.Contents?.filter((obj) => obj.Key.endsWith("-config.json")) || [];

  for (const obj of jsonFiles) {
    const baseName = path.basename(obj.Key, "-config.json");
    await importLambda(
      baseName,
      path.dirname(obj.Key) === "." ? "" : path.dirname(obj.Key) + "/"
    );
  }
}

main().catch(console.error);
