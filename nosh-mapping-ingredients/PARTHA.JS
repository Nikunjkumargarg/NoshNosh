const AWS = require("aws-sdk");
const fs = require("fs");
const path = require("path");
AWS.config.update({
  region: "ap-south-1", // e.g., "ap-south-1"
  accessKeyId: "",
  secretAccessKey: "",
});
const dynamodb = new AWS.DynamoDB.DocumentClient();
const tableName = "Dishes"; // Replace with your actual table name

async function getAllDishesAndSaveToFile() {
  const params = {
    TableName: tableName,
    FilterExpression: "begins_with(SK, :info)",
    ExpressionAttributeValues: { ":info": "INFO#" },
    // No ProjectionExpression — fetches ALL fields
  };

  let items = [];
  let lastEvaluatedKey = null;

  try {
    do {
      const result = await dynamodb
        .scan({ ...params, ExclusiveStartKey: lastEvaluatedKey })
        .promise();

      items = items.concat(result.Items);
      lastEvaluatedKey = result.LastEvaluatedKey;
    } while (lastEvaluatedKey);

    const outputPath = path.join(__dirname, "dish_data.json");
    fs.writeFileSync(outputPath, JSON.stringify(items, null, 2));
    console.log(items);
    //console.log(`✅ Saved ${items.length} dishes to ${outputPath}`);
    return items;
  } catch (error) {
    console.error("❌ Error fetching data from DynamoDB:", error);
    throw error;
  }
}

getAllDishesAndSaveToFile();
