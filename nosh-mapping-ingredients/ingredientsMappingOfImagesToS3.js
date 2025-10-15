// const fs = require("fs").promises;
// const path = require("path");
// const { DynamoDBClient } = require("@aws-sdk/client-dynamodb");
// const {
//   DynamoDBDocumentClient,
//   ScanCommand,
// } = require("@aws-sdk/lib-dynamodb");
// const { S3Client, PutObjectCommand } = require("@aws-sdk/client-s3");

// const client = new DynamoDBClient({
//   region: "ap-south-1",
//   credentials: {
//     secretAccessKey: "",
//     accessKeyId: "",
//   },
// });
// const ddbDocClient = DynamoDBDocumentClient.from(client);
// let skippedData = [];

// const s3Client = new S3Client({
//   region: "ap-south-1",
//   credentials: {
//     secretAccessKey: "",
//     accessKeyId: "",
//   },
// });
// const bucketName = "ingredeintbucket";

// const folderPath = "C:/Users/Damon/Downloads/imagesIngredients/allIngredeints";
// function normalize(str) {
//   return str
//     .toLowerCase()
//     .trim()
//     .replace(/\.(jpg|jpeg|png|gif)$/, ""); // remove extension if left
// }

// function singularize(word) {
//   if (word.endsWith("ies")) {
//     return word.slice(0, -3) + "y"; // berries -> berry
//   }
//   if (word.endsWith("es")) {
//     return word.slice(0, -2); // tomatoes -> tomato
//   }
//   if (word.endsWith("s")) {
//     return word.slice(0, -1); // cashews -> cashew
//   }
//   return word;
// }

// // ✅ async version
// async function readFiles() {
//   const files = await fs.readdir(folderPath);
//   return files.filter((file) =>
//     [".jpg", ".jpeg", ".png", ".gif"].includes(path.extname(file).toLowerCase())
//   );
// }

// async function getAllIngredients() {
//   let ingredients = {};
//   let ExclusiveStartKey = undefined;

//   do {
//     const params = {
//       TableName: "Ingredients",
//       ExclusiveStartKey,
//     };

//     const result = await ddbDocClient.send(new ScanCommand(params));

//     for (const item of result.Items) {
//       const name = item.name || item.Name;
//       if (name && item.id) {
//         ingredients[name.trim()] = item.id;
//       }
//     }

//     ExclusiveStartKey = result.LastEvaluatedKey;
//   } while (ExclusiveStartKey);

//   return ingredients;
// }

// async function MapIdToImagesNames() {
//   const filesDataInSystem = await readFiles();
//   const ingredientFromDatabase = await getAllIngredients();

//   const mapped = filesDataInSystem.map((file) => {
//     const fileName = normalize(file); // remove extension
//     const singularizedFileName = singularize(fileName);
//     // find if any ingredient name matches part of the fileName
//     const match = Object.entries(ingredientFromDatabase).find(([name]) =>
//       singularizedFileName.includes(singularize(name.toLowerCase()))
//     );

//     return {
//       file,
//       ingredientId: match ? match[1] : null,
//     };
//   });

//   return mapped;
// }

// async function uploadFiles(mappedFiles, folderPath) {
//   for (const { file, ingredientId } of mappedFiles) {
//     if (!ingredientId) {
//       console.warn(`⚠️ Skipping ${file}, no ingredientId found`);
//       skippedData.push(file);
//       continue;
//     }
//     console.log("filename", file);
//     console.log("folderpath", folderPath);
//     const filePath = path.join(folderPath, file);
//     const fileContent = await fs.readFile(filePath);
//     const ext = path.extname(file);

//     // S3 key -> folder structure (id/filename)
//     const s3Key = `${ingredientId}/${file}`;

//     const uploadParams = {
//       Bucket: bucketName,
//       Key: s3Key,
//       Body: fileContent,
//       ContentType: ext === ".png" ? "image/png" : "image/jpeg", // set based on ext
//     };

//     try {
//       await s3Client.send(new PutObjectCommand(uploadParams));
//       console.log(`✅ Uploaded: ${s3Key}`);
//     } catch (err) {
//       console.error(`❌ Failed: ${s3Key}`, err);
//     }
//   }
// }

// (async () => {
//   const mapped = await MapIdToImagesNames();
//   await uploadFiles(mapped, folderPath);
//   console.log(skippedData);
// })();


const fs = require("fs").promises;
const path = require("path");
const { S3Client, PutObjectCommand } = require("@aws-sdk/client-s3");

const s3Client = new S3Client({
  region: "ap-south-1",
  credentials: {
    secretAccessKey: "",
    accessKeyId: "",
  },
});

const bucketName = "ingredeintbucket";

// 🔹 Path where your ingredient ID folders exist
const rootFolder =
  "C:/Users/Damon/Downloads/ingredientImage_normalizedNames/ingredientImage_normalizedNames";

async function uploadAll() {
  const ingredientFolders = await fs.readdir(rootFolder);

  for (const folder of ingredientFolders) {
    const folderPath = path.join(rootFolder, folder);
    const stats = await fs.lstat(folderPath);

    if (!stats.isDirectory()) continue; // skip if not a folder

    const files = await fs.readdir(folderPath);

    for (const file of files) {
      const filePath = path.join(folderPath, file);
      const ext = path.extname(file).toLowerCase();
      if (![".jpg", ".jpeg", ".png", ".gif", ".webp"].includes(ext)) continue;

      const fileContent = await fs.readFile(filePath);

      // S3 key: ingredientId/filename
      const s3Key = `${folder}/${file}`;

      const uploadParams = {
        Bucket: bucketName,
        Key: s3Key,
        Body: fileContent,
        ContentType:
          ext === ".png"
            ? "image/png"
            : ext === ".gif"
            ? "image/gif"
            : ext === ".webp"
            ? "image/webp"
            : "image/jpeg", // default
      };

      try {
        await s3Client.send(new PutObjectCommand(uploadParams));
        console.log(`✅ Uploaded: ${s3Key}`);
      } catch (err) {
        console.error(`❌ Failed: ${s3Key}`, err);
      }
    }
  }
}

uploadAll()
  .then(() => console.log("🚀 All uploads finished"))
  .catch((err) => console.error("Error in uploadAll:", err));
