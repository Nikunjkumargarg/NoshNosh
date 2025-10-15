const { DynamoDBClient } = require("@aws-sdk/client-dynamodb");
const {
  DynamoDBDocumentClient,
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
TABLE_NAME = "Ingredients";

async function getAllChoppingStyles() {
  let choppingStyles = [];
  let ExclusiveStartKey = undefined;

  do {
    const params = {
      TableName: TABLE_NAME,
      ExclusiveStartKey,
    };

    const result = await ddbDocClient.send(new ScanCommand(params));
    console.log("🔹 Scan batch:", result.Items?.length || 0);

    for (const item of result.Items || []) {
      if (Array.isArray(item.chopping_styles)) {
        choppingStyles.push(...item.chopping_styles);
      }
    }

    ExclusiveStartKey = result.LastEvaluatedKey;
  } while (ExclusiveStartKey);

  const sanitized = [
    ...new Set(
      choppingStyles.map((style) => style.toString().trim().toLowerCase())
    ),
  ];

  console.log(sanitized);
  console.log("✅ Total unique chopping styles:", sanitized.length);
  return sanitized;
}

getAllChoppingStyles();
