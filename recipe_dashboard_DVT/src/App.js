import React, { useState, useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useNavigate } from "react-router-dom";
import './App.css'
import LoginPage from './pages/LoginPage';
import CreateRecipe from './pages/CreateRecipe';
import Recipes from "./pages/HomePage";
import EditRecipe from "./pages/EditRecipe";
import AddMoreServings from "./pages/AddMoreServings";
import ProtectedRoutes from "./services/ProtectedRoutes";
import DishCategories from "./pages/DishCategories";
import IngredientCategories from "./pages/IngredientCategories";
import MarketingCampaigns from "./pages/MarketingCampaigns";
import Cuisines from "./pages/Cuisines";
import AnalyzeRecipe from "./components/AnalyzeRecipe";
import { Amplify } from 'aws-amplify';
import awsconfig from './aws-exports';

Amplify.configure({
    Auth: {
        mandatorySignIn: true,
        region: awsconfig.aws_cognito_region,
        userPoolId: awsconfig.aws_user_pools_id,
        userPoolWebClientId: awsconfig.aws_user_pools_web_client_id,
        authenticationFlowType: 'USER_PASSWORD_AUTH'
    }
})

const App = () => {
    useEffect(() => {
        const user = localStorage.getItem("user");
        const loginTypeRecipe = localStorage.getItem("loginTypeRecipe");
        const isLoggedInRecipe = localStorage.getItem("isLoggedInRecipe");
        console.log("user:", user);
        console.log("isLoggedInRecipe:", isLoggedInRecipe);
        console.log("loginTypeRecipe:", loginTypeRecipe);
    }, []);

    const login = (userData) => {
        console.log(userData);
        const { attributes, loginTypeRecipe } = userData;
        localStorage.setItem("user", attributes.email);
        localStorage.setItem("name", attributes.name);
        localStorage.setItem("isLoggedInRecipe", true);
        localStorage.setItem("loginTypeRecipe", loginTypeRecipe);
        window.location.href = "/recipes";
    };

    return (
        <BrowserRouter>
            <Routes>
                <Route path="/login" element={<LoginPage login={login} />} />

                {/* Protected routes */}
                <Route path="/" element={<ProtectedRoutes />}>
                    <Route path="/" element={<Recipes />} />
                    <Route path="/recipes" element={<Recipes />} />
                    <Route path="create" element={<CreateRecipe />} />
                    <Route path="edit" element={<EditRecipe />} />
                    <Route path="add-more-servings" element={<AddMoreServings />} />

                    {localStorage.getItem("loginTypeRecipe")!='us' &&
                        <>
                            <Route path="marketing" element={<DishCategories />}></Route>
                            <Route path="marketing/dish-categories" element={<DishCategories />} />
                            <Route path="marketing/ingredient-categories" element={<IngredientCategories />} />
                            <Route path="marketing/campaigns" element={<MarketingCampaigns />} />
                            <Route path="marketing/cuisines" element={<Cuisines />} />
                            <Route path="analyze" element={<AnalyzeRecipe />} />
                        </>
                    }
                </Route>
            </Routes>
        </BrowserRouter>
    );
};

export default App;
