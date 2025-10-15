const {
  CognitoIdentityProviderClient,
  ListUsersCommand,
  AdminSetUserPasswordCommand,
} = require("@aws-sdk/client-cognito-identity-provider");

const client = new CognitoIdentityProviderClient({
  region: "ap-south-1",
  credentials: {
    accessKeyId: "",
    secretAccessKey: "",
  },
});

const userPoolId = "ap-south-1_BMDrvQXpA";
const defaultPassword = "Password@1234";

async function setDefaultPasswords() {
  try {
    let paginationToken = undefined;
    let totalUsers = 0;

    do {
      // Step 1: Get a page of users
      const listCommand = new ListUsersCommand({
        UserPoolId: userPoolId,
        PaginationToken: paginationToken,
        Limit: 60, // max users per request (optional, default is 60)
      });

      const usersResponse = await client.send(listCommand);

      const users = usersResponse.Users || [];
      totalUsers += users.length;

      console.log(`Fetched ${users.length} users in this batch`);

      // Step 2: Loop through and set default password
      for (const user of users) {
        const username = user.Username;
        console.log(`Setting password for ${username}...`);

        const setPasswordCommand = new AdminSetUserPasswordCommand({
          UserPoolId: userPoolId,
          Username: username,
          Password: defaultPassword,
          Permanent: true,
        });

        await client.send(setPasswordCommand);

        console.log(`✅ Password set for ${username}`);
      }

      // Step 3: Prepare for next page
      paginationToken = usersResponse.PaginationToken;
    } while (paginationToken);

    console.log(`✅ Done! Total users updated: ${totalUsers}`);
  } catch (err) {
    console.error("Error:", err);
  }
}

setDefaultPasswords();
