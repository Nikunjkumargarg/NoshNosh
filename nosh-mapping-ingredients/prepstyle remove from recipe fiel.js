const { DynamoDBClient } = require("@aws-sdk/client-dynamodb");
const {
  DynamoDBDocumentClient,
  ScanCommand,
  UpdateCommand,
} = require("@aws-sdk/lib-dynamodb");

const client = new DynamoDBClient({
  region: "ap-south-1",
  credentials: {
    accessKeyId: "",
    secretAccessKey: "",
  },
});

const ddbDocClient = DynamoDBDocumentClient.from(client);
const TABLE_NAME = "Dishes";

async function cleanPrepStyle() {
  let lastKey;

  do {
    const scanRes = await ddbDocClient.send(
      new ScanCommand({
        TableName: TABLE_NAME,
        ExclusiveStartKey: lastKey,
      })
    );

    for (const item of scanRes.Items) {
      if (item.SK.startsWith("RECIPE#") && item.Ingredients?.Slots) {
        const removePaths = [];

        for (const [slotName, ingredients] of Object.entries(
          item.Ingredients.Slots
        )) {
          ingredients.forEach((_, index) => {
            removePaths.push(
              `Ingredients.Slots.${slotName}[${index}].prepStyle`
            );
          });
        }

        // Chunk into smaller updates (e.g. 40 at a time)
        const chunkSize = 40;
        for (let i = 0; i < removePaths.length; i += chunkSize) {
          const chunk = removePaths.slice(i, i + chunkSize);
          const updateExpr = `REMOVE ${chunk.join(", ")}`;

          await ddbDocClient.send(
            new UpdateCommand({
              TableName: TABLE_NAME,
              Key: { DishID: item.DishID, SK: item.SK },
              UpdateExpression: updateExpr,
            })
          );
        }

        console.log(
          `Cleaned prepStyle from ${item.SK} in ${Math.ceil(
            removePaths.length / chunkSize
          )} update(s)`
        );
      }
    }

    lastKey = scanRes.LastEvaluatedKey;
  } while (lastKey);
}

cleanPrepStyle();
