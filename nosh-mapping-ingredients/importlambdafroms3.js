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

// ✅ Selected Lambda names to deploy
const SELECTED_LAMBDAS = [
  "dishes_info_and_recipes_dvt_dev",
  "scan_ingredients",
  "device_app_update_dvt_dev",
  "cooking_dvt_dev",
  "get_cookings_dvt",
  "dishes_dvt_dev",
  "getDish_dvt_dev",
  "dishes_dvt",
  "recipes_dvt",
  "recipe_dashboard_dvt",
  "scan-dish-categories",
  "user_recipe_feature",
  "feedback_dvt_dev",
  "getGroceriesList_dvt",
  "scan_ingredient_categories",
  "get_marketing_and_cuisine_assets",
  "getNoshDVTAttachedToUser",
  "recipe_analyser",
  "twilio_sms_sender",
  "twilio_whatsapp_sender",
  "user_dishes_dvt_dev",
  "user_interactions_dev",
  "updateUser_dvt_dev",
  "getUser_dvt_dev",
  "updateUser_dvt_dev",
  "createUser_dvt_dev",
  "checkUserExistence",
  "userDiet_dvt_dev",
  "user_diet_and_favorites",
  "favDish_dvt_dev",
  "checkUserExistence",
  "user_recipe_feature",
  "userSaveCustomization_dvt_dev",
];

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
      return false;
    } else {
      throw err;
    }
  }
}

// Upgrade unsupported runtimes automatically
function getSupportedRuntime(runtime) {
  const mapping = {
    "nodejs12.x": "nodejs18.x",
    "nodejs14.x": "nodejs18.x",
  };
  if (mapping[runtime]) {
    console.warn(
      `⚠️ Runtime ${runtime} is unsupported. Using ${mapping[runtime]} instead.`
    );
  }
  return mapping[runtime] || runtime;
}

// Cap memory to AWS limits
function sanitizeMemorySize(memorySize) {
  const MAX_MEMORY = 3008;
  if (!memorySize || memorySize > MAX_MEMORY) {
    console.warn(
      `⚠️ MemorySize ${memorySize} is invalid. Using ${MAX_MEMORY} MB instead.`
    );
    return MAX_MEMORY;
  }
  return memorySize;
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

  // Override Role, runtime, and memory
  config.Role = ACCOUNT_B_ROLE;
  config.Runtime = getSupportedRuntime(config.Runtime);
  config.MemorySize = sanitizeMemorySize(config.MemorySize);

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

    // ✅ Deploy only selected Lambdas
    if (!SELECTED_LAMBDAS.includes(baseName)) {
      console.log(`⏭️ Skipping ${baseName}, not in SELECTED_LAMBDAS`);
      continue;
    }

    await importLambda(
      baseName,
      path.dirname(obj.Key) === "." ? "" : path.dirname(obj.Key) + "/"
    );
  }
}

main().catch(console.error);
