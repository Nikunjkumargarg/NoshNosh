require("dotenv").config();
const {
  DynamoDBClient,
  ScanCommand,
  UpdateItemCommand,
} = require("@aws-sdk/client-dynamodb");

const client = new DynamoDBClient({
  region: process.env.AWS_REGION,
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
  },
});

const TABLE_NAME = "cooking_prod";
const BATCH_SIZE = 25; // how many items to update in parallel

async function addRecordType() {
  let lastEvaluatedKey;
  let processed = 0;

  do {
    const scanParams = {
      TableName: TABLE_NAME,
      ExclusiveStartKey: lastEvaluatedKey,
    };

    const data = await client.send(new ScanCommand(scanParams));

    // Split into smaller chunks for parallel processing
    const chunks = [];
    for (let i = 0; i < data.Items.length; i += BATCH_SIZE) {
      chunks.push(data.Items.slice(i, i + BATCH_SIZE));
    }

    for (const chunk of chunks) {
      await Promise.all(
        chunk.map((item) =>
          client.send(
            new UpdateItemCommand({
              TableName: TABLE_NAME,
              Key: {
                userId: item.userId,
                cookingId: item.cookingId,
              },
              UpdateExpression: "SET recordType = :val",
              ExpressionAttributeValues: {
                ":val": { S: "cooking" },
              },
            })
          )
        )
      );

      processed += chunk.length;
      console.log(`✅ Updated ${processed} items`);
    }

    lastEvaluatedKey = data.LastEvaluatedKey;
  } while (lastEvaluatedKey);

  console.log(`🎯 Finished updating ${processed} items`);
}

addRecordType().catch(console.error);
