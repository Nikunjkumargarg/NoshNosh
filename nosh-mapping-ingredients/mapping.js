const fs = require("fs");
const path = require("path");
const AWS = require("aws-sdk");
const readline = require("readline");

// DynamoDB setup
AWS.config.update({
  region: "ap-south-1", // e.g., "ap-south-1"
  accessKeyId: "",
  secretAccessKey: "",
});

const docClient = new AWS.DynamoDB.DocumentClient();
const csvFilePath = path.join(
  __dirname,
  "NoshData-IngredientChoppingStyles-Sudeep.csv"
);

// STEP 1: Build a name → id map from Ingredients table
async function buildNameToIdMap() {
  const params = {
    TableName: "Ingredients",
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
  console.log("Available ingredients:", Object.keys(nameToIdMap));
  return nameToIdMap;
}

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

    const [ingredientRaw, choppingStyleRaw] = line.split(/,(.+)/); // split only on the first comma
    const ingredient = ingredientRaw?.trim()?.replace(/^"|"$/g, "");
    const choppingStyleStr = choppingStyleRaw?.trim()?.replace(/^"|"$/g, "");

    if (!ingredient || !choppingStyleStr) continue;

    let chopping_styles;

    try {
      chopping_styles = JSON.parse(choppingStyleStr.replace(/'/g, '"'));
    } catch (err) {
      console.error(
        `Error parsing chopping style for ${ingredient}:`,
        choppingStyleStr
      );
      continue;
    }

    const id = nameToIdMap[ingredient];
    if (!id) {
      console.warn(`⚠️ No ID found for ingredient: '${ingredient}'`);
      continue;
    }

    const params = {
      TableName: "Ingredients", // <-- Your table name
      Key: { id }, // assuming `name` is the partition key
      UpdateExpression: "set chopping_styles = :cs",
      ExpressionAttributeValues: {
        ":cs": chopping_styles,
      },
    };

    try {
      await docClient.update(params).promise();
      console.log(`✅ Updated: ${ingredient}`);
    } catch (err) {
      console.error(`❌ Failed to update ${ingredient}:`, err);
    }
  }
}

processCSVAndUpdateDynamoDB();

//processCSVAndUpdateDynamoDB();
// async function testCSVReading() {
//   const fileStream = fs.createReadStream(csvFilePath);
//   const rl = readline.createInterface({
//     input: fileStream,
//     crlfDelay: Infinity,
//   });

//   let isHeader = true;

//   for await (const line of rl) {
//     if (isHeader) {
//       isHeader = false;
//       continue;
//     }

//     const [ingredientRaw, choppingStyleRaw] = line.split(/,(.+)/); // split at first comma
//     const ingredient = ingredientRaw?.trim()?.replace(/^"|"$/g, "");
//     const choppingStyleStr = choppingStyleRaw?.trim()?.replace(/^"|"$/g, "");

//     let chopping_styles;
//     try {
//       chopping_styles = JSON.parse(choppingStyleStr.replace(/'/g, '"'));
//     } catch (err) {
//       console.error(`Error parsing for ${ingredient}:`, err);
//       continue;
//     }

//     console.log("✅ CSV Row Parsed:", {
//       ingredient,
//       chopping_styles,
//     });
//   }
// }

// testCSVReading();

// async function testDynamoDBConnection() {
//   const params = {
//     TableName: "ingredients_dev",
//     Key: {
//       id: "328",
//       name: "walnuts", // Use a name you know exists
//     },
//   };

//   try {
//     const result = await docClient.get(params).promise();
//     console.log("✅ DynamoDB Connected. Result:", result.Item);
//   } catch (err) {
//     console.error("❌ DynamoDB Connection Failed:", err);
//   }
// }

// testDynamoDBConnection();
