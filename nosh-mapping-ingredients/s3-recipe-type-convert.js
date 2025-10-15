const {
  S3Client,
  ListObjectsV2Command,
  HeadObjectCommand,
  CopyObjectCommand,
} = require("@aws-sdk/client-s3");

const s3 = new S3Client({
  region: "ap-south-1",
  credentials: {
    accessKeyId: "",
    secretAccessKey: "",
  },
});

const bucketName = "amplify-noshapp-dev-124225-deployment";

async function fixRecipeContentTypes() {
  let continuationToken = undefined;
  let fixedFiles = [];

  do {
    const listCommand = new ListObjectsV2Command({
      Bucket: bucketName,
      ContinuationToken: continuationToken,
    });

    const listResponse = await s3.send(listCommand);

    for (const obj of listResponse.Contents || []) {
      const key = obj.Key;

      if (key.endsWith(".recipe")) {
        // Get metadata
        const headCommand = new HeadObjectCommand({
          Bucket: bucketName,
          Key: key,
        });

        const headResponse = await s3.send(headCommand);
        const currentType = headResponse.ContentType;

        if (currentType === "image/webp") {
          console.log(`🔧 Fixing ContentType for: ${key} (was: image/webp)`);

          const copyCommand = new CopyObjectCommand({
            Bucket: bucketName,
            CopySource: `${bucketName}/${key}`,
            Key: key,
            ContentType: "text/plain",
            Metadata: headResponse.Metadata || {},
            MetadataDirective: "REPLACE",
          });

          await s3.send(copyCommand);
          fixedFiles.push(key);
        }
      }
    }

    continuationToken = listResponse.IsTruncated
      ? listResponse.NextContinuationToken
      : undefined;
  } while (continuationToken);

  console.log(`\n✅ Total files fixed: ${fixedFiles.length}`);
  if (fixedFiles.length > 0) {
    console.log("📝 Files:");
    fixedFiles.forEach((f) => console.log(" -", f));
  }
}

fixRecipeContentTypes().catch(console.error);
