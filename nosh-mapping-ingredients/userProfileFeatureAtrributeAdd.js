const {
  DynamoDBClient,
  ScanCommand,
  UpdateItemCommand,
} = require("@aws-sdk/client-dynamodb");

const client = new DynamoDBClient({
  region: "ap-south-1",
  credentials: {
    accessKeyId: "",
    secretAccessKey: "",
  },
});

const TABLE_NAME = "Users";

// features data to add
const featuresData = {
  M: {
    editRecipe: {
      M: {
        expiry: { S: "5184000000" }, // 60 days in ms
        isEditRecipeActive: { BOOL: true },
      },
    },
  },
};

// 🔹 Fetch all PROFILE# users
async function getAllProfileUsers() {
  let lastEvaluatedKey = undefined;
  let allItems = [];

  do {
    const params = {
      TableName: TABLE_NAME,
      FilterExpression: "begins_with(SK, :profile)",
      ExpressionAttributeValues: {
        ":profile": { S: "PROFILE#" },
      },
      ExclusiveStartKey: lastEvaluatedKey,
    };

    const command = new ScanCommand(params);
    const result = await client.send(command);

    allItems = allItems.concat(result.Items || []);
    lastEvaluatedKey = result.LastEvaluatedKey; // pagination
  } while (lastEvaluatedKey);

  console.log(allItems);
  return allItems;
}

getAllProfileUsers();

// 🔹 Update features for a user item
// async function updateUserFeatures(user) {
//   const params = {
//     TableName: TABLE_NAME,
//     Key: {
//       PK: user.PK, // userId
//       SK: user.SK, // PROFILE#
//     },
//     UpdateExpression: "REMOVE #features",
//     ExpressionAttributeNames: {
//       "#features": "features",
//     },
//   };

//   await client.send(new UpdateItemCommand(params));
//   console.log(`🗑️ Removed features from user: ${user.PK.S} - ${user.SK.S}`);
// }

// 🔹 Main
// async function main() {
//   try {
//     const users = await getAllProfileUsers();

//     console.log(`Found ${users.length} PROFILE# users. Updating...`);

//     for (const user of users) {
//       await updateUserFeatures(user);
//     }

//     console.log("🎉 All PROFILE# users updated with features.");
//   } catch (err) {
//     console.error("Error:", err);
//   }
// }

// main();
