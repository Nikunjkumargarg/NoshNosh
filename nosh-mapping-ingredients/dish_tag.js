const fs = require("fs");
const path = require("path");
const readline = require("readline");
const pluralize = require("pluralize");
const csvFilePath = path.join(__dirname, "dish_table.csv");
const stringSimilarity = require("string-similarity");
const tableName = "Dishes";
const AWS = require("aws-sdk");
require("dotenv").config();

AWS.config.update({
  region: "ap-south-1", // e.g., "ap-south-1"
  accessKeyId: "",
  secretAccessKey: "",
});

const dynamodb = new AWS.DynamoDB.DocumentClient();

async function getNamesFromCSV() {
  const dishNameSet = new Set();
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
    const [rawDishName] = line.split(",");
    const DishName = rawDishName.replace(/^"|"$/g, "");
    const cleanedName = DishName.trim().toLowerCase();
    if (DishName && !dishNameSet.has(cleanedName)) {
      dishNameSet.add(cleanedName);
    }
  }

  console.log(dishNameSet);
  return dishNameSet;
}

async function getNamesFromDynamoDB() {
  const dishes = new Map();
  let ExclusiveStartKey;

  do {
    const result = await dynamodb
      .scan({
        TableName: tableName,
        ProjectionExpression: "#id, #name",
        ExpressionAttributeNames: {
          "#id": "DishID",
          "#name": "DishName",
        },
        ExclusiveStartKey,
      })
      .promise();

    result.Items.forEach((item) => {
      if (item.DishID && item.DishName) {
        const id = item.DishID;
        const name = item.DishName.trim().toLowerCase();
        dishes.set(id, name);
      }
    });

    ExclusiveStartKey = result.LastEvaluatedKey;
  } while (ExclusiveStartKey);

  const dishesArray = Array.from(dishes.entries()).map(
    ([dishId, dishName]) => ({
      dishId,
      dishName,
    })
  );
  console.log(dishesArray);
  return dishesArray;
}

async function getDishChipsMapFromCSV() {
  const dishChipsMap = {};
  const missingChipsDishes = [];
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
      chips: chips,
    };
  }

  console.log(dishChipsMap);
  return dishChipsMap;
}

async function getDishChipsMapFromCSVCountMissing() {
  const dishChipsMap = {};
  const missingChipsDishes = []; // 👈 to store dishes with no chips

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

    // store into map
    dishChipsMap[dishName] = { chips };

    // track dishes with empty chips
    if (chips.length === 0) {
      missingChipsDishes.push(dishName);
    }
  }

  console.log("🟠 Dishes with no chips:", missingChipsDishes);
  console.log("🔢 Total:", missingChipsDishes.length);

  return dishChipsMap;
}

// async function updateDishesWithChips() {
//   const csvDishMap = await getDishChipsMapFromCSV();
//   const dynamoDishes = await getNamesFromDynamoDB();

//   for (const { dishId, dishName } of dynamoDishes) {
//     const chipsData = csvDishMap[dishName];
//     if (chipsData) {
//       try {
//         await dynamodb
//           .update({
//             TableName: tableName,
//             Key: { DishID: dishId, SK: `INFO#${dishId}` },
//             UpdateExpression: "SET dish_tags = :chips",
//             ExpressionAttributeValues: {
//               ":chips": chipsData.chips,
//             },
//           })
//           .promise();

//         console.log(`✅ Updated "${dishName}" with chips:`, chipsData.chips);
//       } catch (err) {
//         console.error(`❌ Failed to update "${dishName}":`, err.message);
//       }
//     } else {
//       console.log(`⚠️  No chips found for: ${dishName}`);
//     }
//   }
// }

// async function updateDishesWithChips() {
//   const csvDishMap = await getDishChipsMapFromCSV();
//   const dynamoDishes = await getNamesFromDynamoDB();

//   const skippedDishes = [];

//   for (const { dishId, dishName } of dynamoDishes) {
//     const chipsData = csvDishMap[dishName];

//     if (chipsData && chipsData.chips.length > 0) {
//       try {
//         await dynamodb
//           .update({
//             TableName: tableName,
//             Key: { DishID: dishId, SK: `INFO#${dishId}` },
//             UpdateExpression: "SET dish_tags = :chips",
//             ExpressionAttributeValues: {
//               ":chips": chipsData.chips,
//             },
//           })
//           .promise();

//         console.log(`✅ Updated "${dishName}" with chips:`, chipsData.chips);
//       } catch (err) {
//         console.error(`❌ Failed to update "${dishName}":`, err.message);
//       }
//     } else {
//       skippedDishes.push(dishName);
//       console.log(`⚠️  Skipped "${dishName}" - no chips found`);
//     }
//   }

//   console.log(`\nTotal skipped dishes: ${skippedDishes.length}`);
//   console.log("Skipped dish names:", skippedDishes);
// }

// Run the update

async function updateDishesWithChips() {
  const csvDishMap = await getDishChipsMapFromCSV();
  const dynamoDishes = await getNamesFromDynamoDB();

  const skippedDishes = [];
  const updatedDishes = [];

  for (const { dishId, dishName } of dynamoDishes) {
    const normalizedDishName = dishName.trim().toLowerCase();
    const chipsData = csvDishMap[normalizedDishName];

    if (chipsData && chipsData.chips.length > 0) {
      try {
        await dynamodb
          .update({
            TableName: tableName,
            Key: { DishID: dishId, SK: `INFO#${dishId}` },
            UpdateExpression: "SET dish_tags = :chips",
            ExpressionAttributeValues: {
              ":chips": chipsData.chips,
            },
          })
          .promise();

        console.log(`✅ Updated "${dishName}" with chips:`, chipsData.chips);
        updatedDishes.push(dishName);
      } catch (err) {
        console.error(`❌ Failed to update "${dishName}":`, err.message);
      }
    } else {
      skippedDishes.push(dishName);
      console.log(`⚠️  Skipped "${dishName}" - No matching chips found`);
    }
  }

  console.log("\n========== Summary ==========");
  console.log(`✅ Updated dishes count: ${updatedDishes.length}`);
  console.log(`⚠️  Skipped dishes count: ${skippedDishes.length}`);
  console.log(`⚠️  Skipped dishes:\n`, skippedDishes);
}

getNamesFromDynamoDB();

// async function main() {
//   const csvSet = await getNamesFromCSV();
//   const dynamoArray = await getNamesFromDynamoDB();

//   const dynamoNameSet = new Set(
//     dynamoArray.map((d) => d.dishName.trim().toLowerCase())
//   );

//   const missingInDynamo = [...csvSet].filter(
//     (name) => !dynamoNameSet.has(name)
//   );

//   console.log("\n❌ Dish names missing in DynamoDB:", missingInDynamo.length);
//   console.table(missingInDynamo.map((name) => ({ dishName: name })));
// }
