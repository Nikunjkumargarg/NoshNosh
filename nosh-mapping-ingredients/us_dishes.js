const AWS = require("aws-sdk");
const fs = require("fs");
const path = require("path");

AWS.config.update({
  region: "ap-south-1",
  accessKeyId: "",
  secretAccessKey: "",
});

const dynamodb = new AWS.DynamoDB.DocumentClient();
const tableName = "Dishes";

async function getOnlyRecipeEntries() {
  const allItems = [];
  let ExclusiveStartKey;

  do {
    const result = await dynamodb
      .scan({
        TableName: tableName,
        ExclusiveStartKey,
        FilterExpression: "begins_with(SK, :prefix)",
        ExpressionAttributeValues: {
          ":prefix": "INFO#",
        },
      })
      .promise();

    allItems.push(...result.Items);
    ExclusiveStartKey = result.LastEvaluatedKey;
  } while (ExclusiveStartKey);

  console.log(`Total recipe entries: ${allItems.length}`);
  return allItems;
}

async function run() {
  try {
    const dishes = await getOnlyRecipeEntries();

    for (const dish of dishes) {
      const dishId = dish.DishID || dish.PK || "unknownID";
      const dishName = dish.DishName || "unknownDish";

      // clean folder name (remove spaces/special chars)
      const safeDishName = dishName.replace(/[^a-z0-9_\-]/gi, "_");
      const folderName = `${dishId}-${safeDishName}`;
      const folderPath = path.join(__dirname, "dishess", folderName);

      // create folder only (no JSON file)
      fs.mkdirSync(folderPath, { recursive: true });

      // create subfolders 1..5
      for (let i = 1; i <= 5; i++) {
        const subFolderPath = path.join(folderPath, i.toString());
        fs.mkdirSync(subFolderPath, { recursive: true });
      }

      console.log(`📂 Created folder: ${folderPath}`);
    }
  } catch (err) {
    console.error("❌ Error:", err);
  }
}

run();
