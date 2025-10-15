const { DynamoDBClient } = require("@aws-sdk/client-dynamodb");
const {
  DynamoDBDocumentClient,
  ScanCommand,
} = require("@aws-sdk/lib-dynamodb");
const fs = require("fs");

const client = new DynamoDBClient({
  region: "ap-south-1",
  credentials: {
    accessKeyId: "",
    secretAccessKey: "",
  },
}); // change region if needed
const ddbDocClient = DynamoDBDocumentClient.from(client);

const INGREDIENTS_TABLE = "Ingredients";
const DISHES_TABLE = "Dishes";

async function getAllItems(tableName) {
  let items = [];
  let lastEvaluatedKey = undefined;

  do {
    const data = await ddbDocClient.send(
      new ScanCommand({
        TableName: tableName,
        ExclusiveStartKey: lastEvaluatedKey,
      })
    );

    items = items.concat(data.Items || []);
    lastEvaluatedKey = data.LastEvaluatedKey;
  } while (lastEvaluatedKey);

  return items;
}

function mismatchesToCSV(mismatches) {
  if (!mismatches.length) return "";

  // Get headers from object keys
  const headers = Object.keys(mismatches[0]);
  const csvRows = [headers.join(",")];

  for (const row of mismatches) {
    const values = headers.map((h) => {
      let val = row[h];

      // stringify arrays/objects
      if (Array.isArray(val)) val = val.join(" | ");
      if (typeof val === "object" && val !== null) val = JSON.stringify(val);

      // escape quotes and commas
      return `"${String(val).replace(/"/g, '""')}"`;
    });
    csvRows.push(values.join(","));
  }

  return csvRows.join("\n");
}

async function findMismatches() {
  const ingredients = await getAllItems(INGREDIENTS_TABLE);
  const ingredientsById = {};
  for (const ing of ingredients) {
    ingredientsById[ing.id] = ing.chopping_styles || [];
  }

  const dishes = await getAllItems(DISHES_TABLE);

  let mismatches = [];

  for (const dish of dishes) {
    const slots = dish?.Ingredients?.Slots || {};
    for (const slotKey of Object.keys(slots)) {
      for (const ing of slots[slotKey]) {
        const allowed = ingredientsById[ing.id] || [];
        const styleInDish = (ing["Chopping Style"] || "").trim();

        if (styleInDish && !allowed.includes(styleInDish)) {
          mismatches.push({
            DishID: dish.DishID,
            RecipeID: dish.RecipeID,
            IngredientID: ing.id,
            IngredientName: ing.Ingredient,
            UsedChoppingStyle: styleInDish,
            AllowedChoppingStyles: allowed,
          });
        }
      }
    }
  }

  console.log("❌ Mismatches found:", mismatches.length);

  if (mismatches.length > 0) {
    const csvData = mismatchesToCSV(mismatches);
    fs.writeFileSync("mismatches.csv", csvData);
    console.log("✅ CSV file saved as mismatches.csv");
  }
}

findMismatches().catch(console.error);
