const AWS = require("aws-sdk");
const fs = require("fs");
const readline = require("readline");
const path = require("path");
require("dotenv").config();

AWS.config.update({
  region: "ap-south-1", // e.g., "ap-south-1"
  accessKeyId: "",
  secretAccessKey: "",
});

const dynamodb = new AWS.DynamoDB.DocumentClient();
const tableName = "Dishes_US";
const csvFilePath = path.join(__dirname, "dish_table.csv");

async function getDishChipsMapFromCSV() {
  const dishChipsMap = {};
  const rl = readline.createInterface({
    input: fs.createReadStream(csvFilePath),
    crlfDelay: Infinity,
  });

  let isHeader = true;
  for await (const line of rl) {
    if (isHeader) {
      isHeader = false;
      continue;
    }

    const columns = line.split(",");
    if (columns.length < 1) continue;

    const rawDishName = columns[0].replace(/^"|"$/g, "");
    const dishName = rawDishName.trim().toLowerCase();
    if (!dishName) continue;

    const chips = columns
      .slice(1)
      .map((chip) => chip.trim().replace(/^"|"$/g, "").toLowerCase())
      .filter((chip) => chip !== '""' && chip !== "");

    dishChipsMap[dishName] = {
      chips,
    };
  }
  console.log("Total dishes in CSV:", Object.keys(dishChipsMap).length);
  return dishChipsMap;
}

async function getDynamoDishMap() {
  const dishMap = new Map();
  const params = {
    TableName: tableName,
    FilterExpression: "begins_with(SK, :info)",
    ExpressionAttributeValues: { ":info": `INFO#` },
    ProjectionExpression: "DishID, DishName",
  };

  let items = [];
  let lastEvaluatedKey = null;

  do {
    const result = await dynamodb
      .scan({ ...params, ExclusiveStartKey: lastEvaluatedKey })
      .promise();
    items = items.concat(result.Items);
    lastEvaluatedKey = result.LastEvaluatedKey;
  } while (lastEvaluatedKey);

  items.forEach((item) => {
    if (item.DishName) {
      dishMap.set(item.DishName.trim().toLowerCase(), item.DishID);
    }
  });
  console.log(dishMap);
  return dishMap;
}

async function updateDishTagsFromCSV() {
  const csvDishMap = await getDishChipsMapFromCSV();
  const dynamoDishMap = await getDynamoDishMap();

  const notInDynamo = [];
  const emptyChipDishes = [];
  const updatedChipsData = [];
  let updatedCount = 0;
  let skippedCount = 0;

  for (const [dishName, chipsData] of Object.entries(csvDishMap)) {
    const dishId = dynamoDishMap.get(dishName);

    if (!dishId) {
      notInDynamo.push(dishName);
      continue;
    }

    if (!chipsData.chips || chipsData.chips.length === 0) {
      skippedCount++;
      emptyChipDishes.push(dishName);
      console.log(`⚠️  Skipped "${dishName}" due to empty chips`);
      continue;
    }

    try {
      await dynamodb
        .update({
          TableName: tableName,
          Key: { DishID: dishId, SK: `INFO#${dishId}` },
          UpdateExpression: "SET PreparationTags = :chips",
          ExpressionAttributeValues: {
            ":chips": chipsData.chips,
          },
        })
        .promise();

      console.log(`✅ Updated "${dishName}" with chips:`, chipsData.chips);
      updatedChipsData.push(dishName);
      updatedCount++;
    } catch (err) {
      console.error(`❌ Failed to update "${dishName}":`, err.message);
    }
  }

  //console.log("\n📊 Final Report:");
  console.log("✅ Updated dishes:", updatedCount);
  console.log("⚠️  Skipped (empty chips):", skippedCount);
  console.log("❌ Not found in DynamoDB:", notInDynamo.length);
  console.log("❌ empty chip dishes:", emptyChipDishes.length);
  console.log(notInDynamo);
  console.log(JSON.stringify(emptyChipDishes, null, 2));
  console.log(JSON.stringify(updatedChipsData, null, 2));
}
updateDishTagsFromCSV();

async function removeDishTagsForEmptyChips(
  csvDishMap,
  dynamoDishMap,
  tableName,
  dynamodb
) {
  let skippedCount = 0;
  const emptyChipDishes = [];

  for (const [dishName, chipsData] of Object.entries(csvDishMap)) {
    if (!chipsData.chips || chipsData.chips.length === 0) {
      skippedCount++;
      emptyChipDishes.push(dishName);

      const dishId = dynamoDishMap.get(dishName);
      if (dishId) {
        try {
          await dynamodb
            .update({
              TableName: tableName,
              Key: { DishID: dishId, SK: `INFO#${dishId}` },
              UpdateExpression: "REMOVE dish_tags",
            })
            .promise();

          console.log(`🗑️ Removed dish_tags from "${dishName}"`);
        } catch (err) {
          console.error(
            `❌ Error removing dish_tags from "${dishName}":`,
            err.message
          );
        }
      } else {
        console.log(
          `⚠️ Dish "${dishName}" not found in DynamoDB, skipping removal.`
        );
      }
    }
  }

  console.log(
    `✅ Finished. Skipped: ${skippedCount}, dishes with empty chips: ${emptyChipDishes.length}`
  );
}

// (async function main() {
//   const csvDishMap = await getDishChipsMapFromCSV();
//   const dynamoDishMap = await getDynamoDishMap();
//   await removeDishTagsForEmptyChips(
//     csvDishMap,
//     dynamoDishMap,
//     tableName,
//     dynamodb
//   );
// })();
