const fs = require("fs");
const path = require("path");
const AWS = require("aws-sdk");
const readline = require("readline");
require("dotenv").config(); // Load .env for AWS credentials

// AWS DynamoDB setup (credentials via env vars or IAM role)
AWS.config.update({
  region: "ap-south-1", // e.g., "ap-south-1"
  accessKeyId: process.env.AWS_ACCESS_KEY_ID,
  secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
});

const docClient = new AWS.DynamoDB.DocumentClient();
const csvFilePath = path.join(
  __dirname,
  "NoshData-IngredientChoppingStyles-Sudeep.csv"
);

// STEP 1: Build a name → id map from Ingredients table
async function buildNameToIdMap() {
  const params = {
    TableName: "Ingredients_US",
    ProjectionExpression: "id, #n",
    ExpressionAttributeNames: {
      "#n": "name",
    },
  };

  let items = [];
  do {
    const data = await docClient.scan(params).promise();
    items = items.concat(data.Items);
    params.ExclusiveStartKey = data.LastEvaluatedKey;
  } while (params.ExclusiveStartKey);

  const nameToIdMap = {};
  items.forEach((item) => {
    if (item.name) {
      nameToIdMap[item.name.trim().toLowerCase()] = item.id;
    }
  });

  console.log(`✅ Loaded ${Object.keys(nameToIdMap).length} ingredient names`);
  return nameToIdMap;
}

// STEP 2: Read CSV and update DynamoDB
async function processCSVAndUpdateDynamoDB() {
  const nameToIdMap = await buildNameToIdMap();
  const fileStream = fs.createReadStream(csvFilePath);
  const rl = readline.createInterface({
    input: fileStream,
    crlfDelay: Infinity,
  });

  let isHeader = true;

  for await (const line of rl) {
    if (isHeader) {
      isHeader = false;
      continue;
    }

    const [ingredientRaw, choppingStyleRaw] = line.split(/,(.+)/); // Split on first comma
    const ingredient = ingredientRaw
      ?.trim()
      ?.replace(/^"|"$/g, "")
      .toLowerCase();
    const choppingStyleStr = choppingStyleRaw?.trim()?.replace(/^"|"$/g, "");

    if (!ingredient || !choppingStyleStr) {
      console.warn(`⚠️ Skipped invalid row: ${line}`);
      continue;
    }

    let chopping_styles;
    try {
      chopping_styles = JSON.parse(choppingStyleStr.replace(/'/g, '"'));
      if (!Array.isArray(chopping_styles)) {
        throw new Error("Parsed chopping styles is not an array");
      }
    } catch (err) {
      console.error(
        `❌ Error parsing chopping style for "${ingredient}":`,
        err.message
      );
      continue;
    }

    const id = nameToIdMap[ingredient];
    if (!id) {
      console.warn(`⚠️ Ingredient not found in DB: '${ingredient}'`);
      continue;
    }

    const params = {
      TableName: "Ingredients_US",
      Key: { id },
      UpdateExpression: "SET chopping_styles = :cs",
      ExpressionAttributeValues: {
        ":cs": chopping_styles,
      },
    };

    try {
      await docClient.update(params).promise();
      console.log(
        `✅ Updated "${ingredient}" with ${chopping_styles.length} chopping style(s)`
      );
    } catch (err) {
      console.error(`❌ Failed to update "${ingredient}":`, err.message);
    }
  }

  console.log("🎉 All rows processed.");
}

processCSVAndUpdateDynamoDB();
