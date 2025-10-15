const { DynamoDBClient } = require("@aws-sdk/client-dynamodb");
const {
  DynamoDBDocumentClient,
  ScanCommand,
} = require("@aws-sdk/lib-dynamodb");
const fs = require("fs");

// ⚙️ CONFIGURATION
const REGION = "ap-south-1"; // your region
const TABLE_NAME = "Ingredients"; // your DynamoDB table name
const OUTPUT_FILE = "./dynamodb-data.json"; // file to save results

// Initialize DynamoDB Client
const client = new DynamoDBClient({
  region: REGION,
  credentials: {
    secretAccessKey: "",
    accessKeyId: "",
  },
});
const docClient = DynamoDBDocumentClient.from(client);

async function scanAllData() {
  let items = [];
  let ExclusiveStartKey = undefined;

  console.log(`⏳ Scanning DynamoDB table: ${TABLE_NAME}`);

  try {
    do {
      const params = {
        TableName: TABLE_NAME,
        ExclusiveStartKey,
      };

      const data = await docClient.send(new ScanCommand(params));

      if (data.Items) {
        items = items.concat(data.Items);
      }

      ExclusiveStartKey = data.LastEvaluatedKey;
      console.log(`Fetched ${items.length} items so far...`);
    } while (ExclusiveStartKey);

    console.log(`✅ Scan complete. Total items: ${items.length}`);

    // Save to JSON file
    fs.writeFileSync(OUTPUT_FILE, JSON.stringify(items, null, 2));
    console.log(`💾 Data saved to ${OUTPUT_FILE}`);
  } catch (error) {
    console.error("❌ Error scanning table:", error);
  }
}

scanAllData();
