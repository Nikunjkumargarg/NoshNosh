const { DynamoDBClient } = require("@aws-sdk/client-dynamodb");
const {
  DynamoDBDocumentClient,
  ScanCommand,
} = require("@aws-sdk/lib-dynamodb");
const fs = require("fs");

// ---------- CONFIG ----------
const client = new DynamoDBClient({
  region: "ap-south-1",
  credentials: {
    secretAccessKey: "",
    accessKeyId: "",
  },
});
const ddbDocClient = DynamoDBDocumentClient.from(client);

const DISHES_TABLE = "Dishes"; // replace with your table name
const CUISINES_TABLE = "Cuisines"; // replace with your table name
const DISH_CATEGORY_TABLE = "Dish_categories";

async function scanAllDishes() {
  let lastEvaluatedKey = undefined;
  let allItems = [];

  do {
    const params = {
      TableName: DISHES_TABLE,
      FilterExpression: "begins_with(SK, :info)",
      ExpressionAttributeValues: { ":info": "INFO#" },
      ProjectionExpression: "DishID, DishName, SK",
      ExclusiveStartKey: lastEvaluatedKey,
    };

    const resp = await ddbDocClient.send(new ScanCommand(params));

    if (resp.Items) {
      allItems = allItems.concat(resp.Items);
    }

    lastEvaluatedKey = resp.LastEvaluatedKey;
  } while (lastEvaluatedKey);
  return allItems;
}

async function scanAllCuisines() {
  let lastEvaluatedKey = undefined;
  let allItems = [];

  do {
    const params = {
      TableName: CUISINES_TABLE,
      ProjectionExpression: "CuisineName, AssociatedDishes",
      ExclusiveStartKey: lastEvaluatedKey,
    };

    const resp = await ddbDocClient.send(new ScanCommand(params));

    if (resp.Items) {
      allItems = allItems.concat(resp.Items);
    }

    lastEvaluatedKey = resp.LastEvaluatedKey;
  } while (lastEvaluatedKey);
  return allItems;
}

async function scanAllCategories() {
  let lastEvaluatedKey = undefined;
  let allItems = [];

  do {
    const params = {
      TableName: DISH_CATEGORY_TABLE,
      ProjectionExpression: "CategoryName, AssociatedDishes",
      ExclusiveStartKey: lastEvaluatedKey,
    };

    const resp = await ddbDocClient.send(new ScanCommand(params));

    if (resp.Items) {
      allItems = allItems.concat(resp.Items);
    }

    lastEvaluatedKey = resp.LastEvaluatedKey;
  } while (lastEvaluatedKey);
  console.log(allItems);
  return allItems;
}

// ---------- FUNCTION ----------
async function getAllDishesWithCuisines() {
  // 1. Fetch all dishes where SK starts with INFO#
  const dishes = await scanAllDishes();
  const cuisines = await scanAllCuisines();
  const categories = await scanAllCategories();

  const dishCuisineMap = {};
  cuisines.forEach((c) => {
    (c.AssociatedDishes || []).forEach((dishId) => {
      if (!dishCuisineMap[dishId]) dishCuisineMap[dishId] = [];
      dishCuisineMap[dishId].push(c.CuisineName);
    });
  });

  const dishCategoryMap = {};
  categories.forEach((c) => {
    (c.AssociatedDishes || []).forEach((dishId) => {
      if (!dishCategoryMap[dishId]) dishCategoryMap[dishId] = [];
      dishCategoryMap[dishId].push(c.CategoryName);
    });
  });

  const results = dishes.map((dish) => {
    const associatedCuisines = dishCuisineMap[dish.DishID] || [];
    const dishCategory = dishCategoryMap[dish.DishID];
    const categoryStr = Array.isArray(dishCategory)
      ? dishCategory.join(", ") // join multiple with commas
      : dishCategory || "";
    console.log(dishCategory);
    return {
      DishID: dish.DishID,
      DishCategory: categoryStr,
      DishName: dish.DishName,
      Cuisines: associatedCuisines, // full array, any length
    };
  });
  console.log(results);
  return results;
}

// ---------- SAVE TO CSV ----------
function saveToCSV(rows, fileName) {
  // 1. Find max cuisines count
  const maxCuisines = Math.max(...rows.map((r) => r.Cuisines.length));

  // 2. Build headers
  const headers = ["DishID", "DishName", "DishCategory"];
  for (let i = 1; i <= maxCuisines; i++) {
    headers.push(`Cuisine${i}`);
  }

  // Helper: escape CSV values
  const escapeCSV = (val) => {
    if (val === undefined || val === null) return "";
    const str = String(val);
    // escape quotes by doubling them
    return `"${str.replace(/"/g, '""')}"`;
  };

  // 3. Convert rows to CSV format
  const csvRows = [];
  csvRows.push(headers.join(",")); // header row

  rows.forEach((r) => {
    const row = [
      escapeCSV(r.DishID),
      escapeCSV(r.DishName),
      escapeCSV(r.DishCategory),
    ];
    for (let i = 0; i < maxCuisines; i++) {
      row.push(escapeCSV(r.Cuisines[i] || ""));
    }
    csvRows.push(row.join(","));
  });

  // 4. Save to file
  fs.writeFileSync(fileName, csvRows.join("\n"), "utf8");
  console.log(`✅ CSV saved: ${fileName}`);
}

// ---------- Example usage ----------
(async () => {
  const rows = await getAllDishesWithCuisines();
  saveToCSV(rows, "dishes_with_cuisines.csv");
})();
