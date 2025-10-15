const fs = require("fs").promises;
const path = require("path");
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
});
const ddbDocClient = DynamoDBDocumentClient.from(client);
async function getUnpublishedDishes() {
  let ExclusiveStartKey;
  const unpublishedDishes = [];

  do {
    const params = {
      TableName: "Dishes",
      ExclusiveStartKey,
      FilterExpression: "isPublished = :val",
      ExpressionAttributeValues: {
        ":val": false, // only unpublished
      },
    };

    const result = await ddbDocClient.send(new ScanCommand(params));

    for (const item of result.Items) {
      const name = item.DishName;
      const id = item.DishID;
      unpublishedDishes.push({ name, id });
    }

    // if (result.Items) {
    //   unpublishedDishes.push(...result.Items);
    // }

    ExclusiveStartKey = result.LastEvaluatedKey;
  } while (ExclusiveStartKey);
  console.log(unpublishedDishes);
  return unpublishedDishes;
}

getUnpublishedDishes();
