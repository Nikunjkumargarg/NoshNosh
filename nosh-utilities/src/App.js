import "./App.css";
import UserScriptsPage from "./pages/UserScriptsPage";
import DishScriptsPage from "./pages/DishScriptsPage";
import NoshScriptsPage from "./pages/NoshScriptsPage";
import AWS from "aws-sdk";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { SidebarProvider } from "./contexts/SidebarContext";

AWS.config.update({
    accessKeyId: process.env.REACT_APP_AWS_ACCESS_KEY_ID,
    secretAccessKey: process.env.REACT_APP_AWS_SECRET_ACCESS_KEY,
    region: process.env.REACT_APP_AWS_REGION,
});

export const s3 = new AWS.S3();
export const dynamoDB = new AWS.DynamoDB.DocumentClient();
export const cognito_client = new AWS.CognitoIdentityServiceProvider();
export const sns = new AWS.SNS();

function App() {
    return (
        <SidebarProvider>
            <BrowserRouter>
                <Routes>
                    <Route path="/" element={<DishScriptsPage />} />
                    <Route path="/user" element={<UserScriptsPage />} />
                    <Route path="/dish" element={<DishScriptsPage />} />
                    <Route path="/nosh" element={<NoshScriptsPage />} />
                </Routes>
            </BrowserRouter>
        </SidebarProvider>
    );
}

export default App;
