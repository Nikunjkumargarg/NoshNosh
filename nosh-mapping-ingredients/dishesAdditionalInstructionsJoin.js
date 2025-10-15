const AWS = require("aws-sdk");
const fs = require("fs");
const path = require("path");

AWS.config.update({
  region: "ap-south-1",
  accessKeyId: "",
  secretAccessKey: "",
});

const dynamodb = new AWS.DynamoDB.DocumentClient();
const tableName = "Dishes_US";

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
          ":prefix": "RECIPE#",
        },
      })
      .promise();

    allItems.push(...result.Items);
    ExclusiveStartKey = result.LastEvaluatedKey;
  } while (ExclusiveStartKey);

  console.log(`Total recipe entries: ${allItems.length}`);
  return allItems;
}

async function updateAdditionalInstructions(dishes) {
  for (const dish of dishes) {
    if (!dish.DishID || !dish.SK) continue; // ensure keys exist

    try {
      await dynamodb
        .update({
          TableName: tableName,
          Key: {
            DishID: dish.DishID, // or your primary key
            SK: dish.SK, // sort key
          },
          UpdateExpression: "SET #ai = :instructions",
          ExpressionAttributeNames: {
            "#ai": "Additional Instructions",
          },
          ExpressionAttributeValues: {
            ":instructions": dish["Additional Instructions"],
          },
        })
        .promise();

      console.log(`✅ Updated: ${dish.SK}`);
    } catch (err) {
      console.error(`❌ Failed to update ${dish.SK}:`, err);
    }
  }
}

async function run() {
  try {
    const dishes = await getOnlyRecipeEntries();

    const cleanedDishes = dishes.map((dish) => {
      return {
        ...dish,
        "Additional Instructions": Array.isArray(
          dish["Additional Instructions"]
        )
          ? [
              dish["Additional Instructions"]
                .filter(Boolean) // remove empty/null/undefined
                .join(", ") // make a single string
                .replace(/\\n/g, "\n"),
            ] // turn "\n" into actual new lines
          : dish["Additional Instructions"] || "",
      };
    });

    // console.log(cleanedDishes);
    await updateAdditionalInstructions(cleanedDishes);
  } catch (err) {
    console.error("❌ Error:", err);
  }
}

run();
