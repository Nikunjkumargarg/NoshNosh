const { DynamoDBClient } = require("@aws-sdk/client-dynamodb");
const {
  DynamoDBDocumentClient,
  QueryCommand,
} = require("@aws-sdk/lib-dynamodb");

const client = new DynamoDBClient({
  region: "ap-south-1",
  credentials: {
    accessKeyId: "",
    secretAccessKey: "",
  },
}); // change region if needed
const docClient = DynamoDBDocumentClient.from(client);

// Sept 22, 2025 cutoff in epoch seconds
const cutoffDate = Math.floor(
  new Date("2025-09-22T00:00:00Z").getTime() / 1000
);

async function fetchNoshIds() {
  try {
    const params = {
      TableName: "Nosh",
      KeyConditionExpression: "PK = :pk",
      FilterExpression: "ActivationDate > :cutoff",
      ExpressionAttributeValues: {
        ":pk": "serial",
        ":cutoff": cutoffDate,
      },
    };

    const result = await docClient.send(new QueryCommand(params));

    // Extract SK (Nosh IDs)
    const noshIds = result.Items?.map((item) => item.SK.split("#")[1]) || [];

    console.log("Nosh IDs:", noshIds);
    return noshIds;
  } catch (err) {
    console.error("Error fetching from DynamoDB:", err);
  }
}

fetchNoshIds();
