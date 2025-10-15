const fs = require("fs");
const Papa = require("papaparse");
const { DynamoDBClient, ReturnValue } = require("@aws-sdk/client-dynamodb");
const {
  DynamoDBDocumentClient,
  UpdateCommand,
  ScanCommand,
} = require("@aws-sdk/lib-dynamodb");

const client = new DynamoDBClient({
  region: "ap-south-1",
  credentials: {
    secretAccessKey: "",
    accessKeyId: "",
  },
}); // change to your region
const ddbDocClient = DynamoDBDocumentClient.from(client);

// Normalize names for better matching
function normalizeName(name) {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9 ]/g, "") // remove special chars
    .replace(/s$/g, ""); // basic plural handling: carrots → carrot
}

function normalizeValue(value) {
  if (!value) return -1; // null, undefined, empty

  let str = value.toString().trim();

  // Handle N/A, NaN, empty
  if (
    str === "" ||
    str.toLowerCase() === "n/a" ||
    str.toLowerCase().includes("nan")
  ) {
    return -1;
  }

  // Remove leading tilde (~approx values)
  str = str.replace(/^~+/, "").trim();

  const num = parseFloat(str);

  if (isNaN(num)) return -1;

  if (str.toLowerCase().includes("mg")) {
    // mg → g
    return parseFloat((num / 1000).toFixed(3));
  }

  if (str.toLowerCase().includes("g")) {
    // already grams
    return parseFloat(num.toFixed(3));
  }

  if (str.toLowerCase().includes("kcal")) {
    // kcal → cal
    return num * 1000;
  }

  if (str.toLowerCase().includes("cal")) {
    return num; // already cal
  }

  return num; // if numeric but no unit, just return number
}

async function getAllIngredients() {
  let ingredients = {};
  let ExclusiveStartKey = undefined;

  do {
    const params = {
      TableName: "Ingredients", // your table name
      ExclusiveStartKey,
    };

    const result = await ddbDocClient.send(new ScanCommand(params));

    for (const item of result.Items) {
      const nameAttr = item.name || item.Name; // handle possible casing differences
      if (!nameAttr) {
        //console.warn("Skipping item without a name attribute:", item);
        continue;
      }

      const name = normalizeName(nameAttr); // normalize here
      const id = item.id;
      if (!id) {
        console.warn(`Skipping item "${name}" because it has no id`);
        continue;
      }

      ingredients[name] = id;
    }

    ExclusiveStartKey = result.LastEvaluatedKey;
  } while (ExclusiveStartKey);
  return ingredients;
}

async function updateIngredientNutrition(ingredientId, nutritionalValues) {
  const params = {
    TableName: "Ingredients",
    Key: { id: ingredientId },
    UpdateExpression: "SET nutritionalValues = :vals",
    ExpressionAttributeValues: {
      ":vals": nutritionalValues,
    },
    ReturnValue: "ALL_NEW",
  };

  const result = await ddbDocClient.send(new UpdateCommand(params));
  //console.log(`Updated ${ingredientId}:`, result.Attributes);
}

function buildNutrition(row) {
  return {
    calories: normalizeValue(row.calories),
    carbohydrate: normalizeValue(row.carbohydrate),
    protein: normalizeValue(row.protein),
    fat: normalizeValue(row.fat),
    saturated_fat: normalizeValue(row.saturated_fat),
    polyunsaturated_fat: normalizeValue(row.polyunsaturated_fat),
    monounsaturated_fat: normalizeValue(row.monounsaturated_fat),
    cholesterol: normalizeValue(row.cholesterol),
    sodium: normalizeValue(row.sodium),
    potassium: normalizeValue(row.potassium),
    fiber: normalizeValue(row.fiber),
    sugar: normalizeValue(row.sugar),
    vitamin_a: normalizeValue(row.vitamin_a),
    vitamin_c: normalizeValue(row.vitamin_c),
    calcium: normalizeValue(row.calcium),
    iron: normalizeValue(row.iron),
  };
}

function delay(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

(async () => {
  const ingredientMap = await getAllIngredients();

  const fileData = fs.readFileSync(
    "Nutritional_Information_Copy_of_per_gram_output.csv_(1).csv",
    "utf8"
  );
  const parsed = Papa.parse(fileData, { header: true, skipEmptyLines: true });

  let finalRows = [];
  let unmatched = new Set();
  let csvKeys = new Set();

  for (const row of parsed.data) {
    const key = normalizeName(row.food_name);
    csvKeys.add(key);
    if (ingredientMap[key]) {
      row.ingredient_id = ingredientMap[key];
      finalRows.push(row);
    } else {
      unmatched.add(row.food_name);
    }
  }

  const dbOnly = Object.keys(ingredientMap).filter(
    (dbKey) => !csvKeys.has(dbKey)
  );

  // Process in batches to avoid throttling
  const BATCH_SIZE = 10;
  const DELAY_BETWEEN_BATCHES = 500;
  for (let i = 0; i < finalRows.length; i += BATCH_SIZE) {
    const batch = finalRows.slice(i, i + BATCH_SIZE);

    // Process each item in the batch sequentially
    for (const row of batch) {
      const nutritionalValues = buildNutrition(row);
      console.log(row.ingredient_id, nutritionalValues);
      await updateIngredientNutrition(row.ingredient_id, nutritionalValues);
    }

    //console.log(`Processed batch ${Math.floor(i / BATCH_SIZE) + 1}`);

    if (i + BATCH_SIZE < finalRows.length) {
      await delay(DELAY_BETWEEN_BATCHES);
    }
  }

  if (unmatched.size) {
    //console.log("\n⚠️ Unmatched food items from CSV:", [...unmatched]);
  }

  if (dbOnly.length) {
    //console.log("\n⚠️ Items in DB but missing in CSV:", dbOnly.length);
  }

  //console.log(`\n✅ Completed updates for ${finalRows.length} items`);
})();
