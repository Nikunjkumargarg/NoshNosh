const AWS = require("aws-sdk");
const tableName = "Dishes_US";
AWS.config.update({
  region: "ap-south-1", // e.g., "ap-south-1"
  accessKeyId: "",
  secretAccessKey: "",
});
const dynamodb = new AWS.DynamoDB.DocumentClient();
async function updateIngredientsOnly() {
  const params = {
    TableName: tableName,
    FilterExpression: "begins_with(SK, :recipe)",
    ExpressionAttributeValues: { ":recipe": "RECIPE#" },
  };

  let items = [];
  let lastEvaluatedKey = null;

  try {
    // Step 1: Fetch all items
    do {
      const result = await dynamodb
        .scan({ ...params, ExclusiveStartKey: lastEvaluatedKey })
        .promise();

      items = items.concat(result.Items);
      lastEvaluatedKey = result.LastEvaluatedKey;
    } while (lastEvaluatedKey);

    console.log(`🔍 Found ${items.length} items`);

    let updatedCounter = 0;
    let updatedDishIDs = [];

    // Step 2: Modify only id + Ingredient fields
    for (const item of items) {
      const slots = item?.Ingredients?.Slots;
      if (!slots) continue;

      let touched = false;

      for (const slotKey of Object.keys(slots)) {
        slots[slotKey] = slots[slotKey].map((slot) => {
          if (
            slot?.id === "112" &&
            slot?.Ingredient === "Chicken (curry cut)"
          ) {
            touched = true;
            return {
              ...slot,
              id: "207",
              Ingredient: "Chicken (thigh boneless)",
            };
          }
          return slot;
        });
      }

      if (touched) {
        console.log(`📝 Updating only id + Ingredient in ${item.DishID}`);

        // Step 3: Put the full item back (only Ingredient/id touched)
        await dynamodb
          .put({
            TableName: tableName,
            Item: item,
          })
          .promise();
        updatedCounter++;
        updatedDishIDs.push(item.DishID);
      }
    }

    console.log(
      "✅ Finished updating all matching items counter",
      updatedCounter
    );
    console.log("updated dish ids", updatedDishIDs.join(", "));
  } catch (err) {
    console.error("❌ Error:", err);
  }
}

updateIngredientsOnly();
