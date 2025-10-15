export const API_BASE_URL_PRODUCTION = "https://jg8v2ijd86.execute-api.ap-south-1.amazonaws.com/dev";
export const API_BASE_URL_TEST = "https://1hj12p0wu0.execute-api.ap-south-1.amazonaws.com/dev";
export const API_BASE_URL_US = "https://dbumkq14u1.execute-api.ap-south-1.amazonaws.com/dev";

export const API_KEY = "UCxyRaQ7FV64vu9jE9R7d5hyO3OkGl7vysWM01q3";

export const S3_BUCKET_PRODUCTION = "amplify-noshapp-dev-124225-deployment";
export const S3_BUCKET_TEST = "dishes-test-bucket";
export const S3_BUCKET_US = "dishes-us-bucket";

export const CATEGORIES_S3_BASE_URL = "https://dish-categories.s3.ap-south-1.amazonaws.com";
 
const loginTypeRecipe = localStorage.getItem("loginTypeRecipe");

const getEnvironmentAndAdminStatus = (loginTypeRecipe) => {
    let environment, isAdmin;
    if (loginTypeRecipe === "production") {
        environment = "production";
        isAdmin = true;
    } else if (loginTypeRecipe === "view-only") {
        environment = "production";
        isAdmin = false;
    } else if (loginTypeRecipe === "test") {
        environment = "test";
        isAdmin = true;
    } else if (loginTypeRecipe === "us") {
        environment = "us";
        isAdmin = true;
    }
    return { environment, isAdmin };
};

const { environment, isAdmin } = getEnvironmentAndAdminStatus(loginTypeRecipe);
console.log("environment: ", environment);
console.log("isAdmin: ", isAdmin);

export const S3_BUCKET = (environment === "us") ? S3_BUCKET_US : 
                        (environment === "production") ? S3_BUCKET_PRODUCTION : S3_BUCKET_TEST;
export const API_BASE_URL = (environment === "us") ? API_BASE_URL_US : 
                           (environment === "production") ? API_BASE_URL_PRODUCTION : API_BASE_URL_TEST;
export const IS_ADMIN = isAdmin;
export const ENVIRONMENT = environment;
export const LOGIN_TYPE_RECIPE = loginTypeRecipe;