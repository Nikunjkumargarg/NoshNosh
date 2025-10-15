const { DynamoDBClient } = require("@aws-sdk/client-dynamodb");
const {
  DynamoDBDocumentClient,
  ScanCommand,
  UpdateCommand,
} = require("@aws-sdk/lib-dynamodb");

const client = new DynamoDBClient({
  region: "ap-south-1",
  credentials: {
    secretAccessKey: "",
    accessKeyId: "",
  },
}); // change to your region
const ddbDocClient = DynamoDBDocumentClient.from(client);

const TABLE_NAME_FEEDBACK = "feedback_prod";
const TABLE_NAME_DISHES = "Dishes_US";

async function getAllDishes() {
  let dishes = [];
  let ExclusiveStartKey = undefined;

  do {
    const params = {
      TableName: TABLE_NAME_DISHES, // your table name
      FilterExpression: "begins_with(SK, :info)",
      ExpressionAttributeValues: { ":info": "INFO#" },
      ExclusiveStartKey,
    };

    const result = await ddbDocClient.send(new ScanCommand(params));
    // console.log(result);
    for (const item of result.Items) {
      dishes.push({ dishId: item.DishID, dishName: item.DishName });
    }
    ExclusiveStartKey = result.LastEvaluatedKey;
  } while (ExclusiveStartKey);
  return dishes;
}

async function getAllFeedbacks() {
  let feedbacks = [];
  let ExclusiveStartKey = undefined;

  do {
    const params = {
      TableName: TABLE_NAME_FEEDBACK, // your table name
      ExclusiveStartKey,
    };

    const result = await ddbDocClient.send(new ScanCommand(params));
    // console.log(result);
    for (const item of result.Items) {
      feedbacks.push({
        overallTaste: parseFloat(item["overallTaste"] || 0),
        dishId: item.dishId,
      });
    }
    ExclusiveStartKey = result.LastEvaluatedKey;
  } while (ExclusiveStartKey);
  //   console.log(feedbacks);
  return feedbacks;
}

async function findAverageRatingsAndReviewscount() {
  let dish_freq_map = {};
  const dishes = await getAllDishes(); // dishId, dishName
  const feedbacks = await getAllFeedbacks(); // overallTaste, dishId

  dishes.forEach((dish) => {
    dish_freq_map[dish.dishId] = {
      totalRating: 0,
      count: 0,
    };
  });

  feedbacks.forEach((item) => {
    let overallTaste = item.overallTaste;
    if (overallTaste !== 0.0 && dish_freq_map[item.dishId]) {
      dish_freq_map[item.dishId].totalRating += overallTaste;
      dish_freq_map[item.dishId].count += 1;
    }
  });

  const averages = Object.entries(dish_freq_map).map(([dishId, dishData]) => {
    const averageRating =
      dishData.count > 0 ? dishData.totalRating / dishData.count : 0;
    // return {
    //   dishId,
    //   averageRating: parseFloat(averageRating.toFixed(2)),
    //   count: dishData.count,
    // };
    return {
      dishId,
      averageRating: 0,
      count: dishData.count,
    };
  });

  console.log(averages);
  return averages;
}

findAverageRatingsAndReviewscount();

async function updateAvgStarAndreviewCountInDishesTable() {
  const computedAverageData = await findAverageRatingsAndReviewscount();
  // console.log(computedAverageData);
  console.log(
    `Found ${computedAverageData.length} dishes with feedback to update...`
  );

  for (const dish of computedAverageData) {
    const params = {
      TableName: TABLE_NAME_DISHES,
      Key: {
        DishID: dish.dishId,
        SK: `INFO#${dish.dishId}`,
      },
      UpdateExpression: "SET averageRating = :avg, ReviewCount = :rc",
      ExpressionAttributeValues: {
        ":avg": dish.averageRating,
        ":rc": dish.count,
      },
    };

    try {
      await ddbDocClient.send(new UpdateCommand(params));
      console.log(
        `✅ Updated dish ${dish.dishId} → averageRating=${dish.averageRating}, ReviewCount=${dish.count}`
      );
    } catch (err) {
      console.error(`❌ Failed to update dish ${dish.dishId}`, err);
    }
  }

  console.log("🎉 Update process finished.");
}

updateAvgStarAndreviewCountInDishesTable();
