import boto3
import json

# AWS config
dynamodb = boto3.resource(
    "dynamodb",
    region_name="ap-south-1",
    aws_access_key_id="",
    aws_secret_access_key=""
)

table_name = "Dishes"
table = dynamodb.Table(table_name)


def get_only_recipe_entries():
    dish_names = []
    exclusive_start_key = None

    while True:
        params = {
            "ProjectionExpression": "DishName",  # only return DishName
            "FilterExpression": "begins_with(SK, :prefix)",
            "ExpressionAttributeValues": {
                ":prefix": "INFO#"
            }
        }

        if exclusive_start_key:
            params["ExclusiveStartKey"] = exclusive_start_key

        response = table.scan(**params)

        items = response.get("Items", [])
        print("items", items)

        for item in items:
            if "DishName" in item:
                dish_names.append(item["DishName"])

        exclusive_start_key = response.get("LastEvaluatedKey")
        if not exclusive_start_key:
            break

    print(f"Total recipe entries: {len(dish_names)}")
    return dish_names


def run():
    try:
        dish_names = get_only_recipe_entries()
        print(dish_names)

        # Save to file
        with open("dishNames.txt", "w", encoding="utf-8") as f:
            f.write("\n".join(dish_names))

        print("✅ Recipes saved to dishNames.txt")
    except Exception as e:
        print("❌ Error:", e)


if __name__ == "__main__":
    run()
