const { DynamoDBClient } = require("@aws-sdk/client-dynamodb");
const XLSX = require("xlsx");
const {
  DynamoDBDocumentClient,
  ScanCommand,
  BatchGetCommand,
  QueryCommand,
} = require("@aws-sdk/lib-dynamodb");

// Initialize DynamoDB client (use env vars or IAM role instead of hardcoding credentials)
const client = new DynamoDBClient({
  region: "ap-south-1",
  credentials: {
    accessKeyId: "",
    secretAccessKey: "",
  },
});
const docClient = DynamoDBDocumentClient.from(client);

const noshTableName = "Nosh";
const userTableName = "Users";

async function fetchUserDetailsBatch(userIds) {
  const userDetails = {};
  const batchSize = 100;

  try {
    for (let i = 0; i < userIds.length; i += batchSize) {
      const batch = userIds.slice(i, i + batchSize);

      const keys = batch.map((userId) => ({
        PK: `USER#${userId}`,
        SK: `PROFILE#${userId}`, // ✅ Confirm this matches your schema
      }));

      const params = {
        RequestItems: {
          [userTableName]: { Keys: keys },
        },
      };

      const command = new BatchGetCommand(params);
      const result = await docClient.send(command);

      if (result.Responses && result.Responses[userTableName]) {
        result.Responses[userTableName].forEach((user) => {
          userDetails[user.PK] = {
            username: user.Username || user.UserName || null,
            phoneNumber: user.LoginID || null,
            email: user.UserEmail || null,
          };
        });
      }

      console.log(
        `Processed batch ${Math.floor(i / batchSize) + 1}: ${
          batch.length
        } users`
      );

      if (i + batchSize < userIds.length) {
        await new Promise((resolve) => setTimeout(resolve, 50));
      }
    }

    return userDetails;
  } catch (error) {
    console.error("Error fetching user details:", error);
    throw error;
  }
}

async function fetchNoshDataWithUserDetails() {
  const allItems = [];
  let lastEvaluatedKey = null;

  try {
    // Step 1: Fetch Nosh items where SK starts with active#
    console.log("Fetching Nosh data...");
    do {
      const params = {
        TableName: noshTableName,
        KeyConditionExpression: "PK = :pk AND begins_with(SK, :skPrefix)",
        ExpressionAttributeValues: {
          ":pk": "active",
          ":skPrefix": "active#",
        },
      };

      if (lastEvaluatedKey) {
        params.ExclusiveStartKey = lastEvaluatedKey;
      }

      const command = new QueryCommand(params);
      const result = await docClient.send(command);

      if (result.Items) {
        allItems.push(...result.Items);
      }

      lastEvaluatedKey = result.LastEvaluatedKey;
      console.log(
        `Fetched ${result.Items?.length || 0} items. Total so far: ${
          allItems.length
        }`
      );
    } while (lastEvaluatedKey);

    // Step 2: Extract unique user IDs
    const uniqueUserIds = [
      ...new Set(allItems.map((item) => item.PrimaryUserID).filter(Boolean)),
    ];
    console.log(`Found ${uniqueUserIds.length} unique users`);

    // Step 3: Fetch user details
    const userDetails = await fetchUserDetailsBatch(uniqueUserIds);

    // Step 4: Merge
    const enrichedData = allItems.map((noshItem) => ({
      IsActive: noshItem.IsActive,
      timeStamp: noshItem.RegisteredOn,
      deviceId: noshItem.SK.split("#")[1],
      ...(userDetails[`USER#${noshItem.PrimaryUserID}`] || null),
    }));

    console.log(`Total enriched items: ${enrichedData.length}`);
    const worksheet = XLSX.utils.json_to_sheet(enrichedData);
    const csv = XLSX.utils.sheet_to_csv(worksheet);
    require("fs").writeFileSync("nosh_user_dataa.csv", csv);
    console.log(enrichedData);
    return enrichedData;
  } catch (error) {
    console.error("Error fetching Nosh data with user details:", error);
    throw error;
  }
}

fetchNoshDataWithUserDetails();
