import React, { useState, useEffect } from "react";
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
  useLocation,
} from "react-router-dom";
import "./App.css";

import LoginPage from "./components/LoginPage";
import Cookings from "./components/Cookings";
import ProtectedRoutes from "./services/ProtectedRoutes";
import Devices from "./components/Devices";
import Home from "./components/Home";
import Errors from "./components/Errors";
import WebSocketComponent from "./components/WebSocketComponent";
import Navbar from "./components/Navbar";
import ServiceHome from "./components/ServiceHome";
import DiagnosisHome from "./components/DiagnosisHome";
import OfflineIndicator from "./components/OfflineIndicator";
import { canAccess } from "./services/AccessControl";
import { Amplify } from "aws-amplify";
import awsconfig from "./aws-exports";
import ReplacementRequests from "./components/ReplacementRequests";
import MessageBox from "./components/MessageBox";
import Analytics from "./components/Analytics";
import DeviceStatusPage from "./components/DeviceStatus";
import Inventory from "./components/Inventory";
import EmployeeHome from "./components/Employee";

const NOSH_DASHBOARDS_API_KEY = process.env.REACT_APP_NOSH_DASHBOARDS_API_KEY;
const NOSH_DASHBOARDS_BASE_URL = process.env.REACT_APP_NOSH_DASHBOARDS_BASE_URL;

Amplify.configure({
  Auth: {
    mandatorySignIn: true,
    region: awsconfig.aws_cognito_region,
    userPoolId: awsconfig.aws_user_pools_id,
    userPoolWebClientId: awsconfig.aws_user_pools_web_client_id,
    authenticationFlowType: "USER_PASSWORD_AUTH",
  },
});

function App() {
  const [isLoggedInCRM, setIsLoggedInCRM] = useState(false);
  const [cookings, setCookings] = useState([]);
  const [feedbacks, setFeedbacks] = useState([]);
  const [dishes, setDishes] = useState([]);
  const [loginType, setLoginType] = useState(null);
  let UNAUTHORIZED_MESSAGE =
    "Unauthorized access. You do not have permission to view this page.";

  const location = useLocation();

  useEffect(() => {
    const user = localStorage.getItem("user");
    const isLoggedInCRM = localStorage.getItem("isLoggedInCRM");
    const loginType = localStorage.getItem("loginType");
    setLoginType(loginType);

    if (isLoggedInCRM === "true") {
      setIsLoggedInCRM(true);
    }

    if (cookings.length === 0) {
      fetchCookingData();
    }

    if (feedbacks.length === 0) {
      fetchFeedbackData();
    }

    if (dishes.length === 0) {
      fetchDishesData();
    }
  }, []);

  const fetchCookingData = async () => {
    try {
      const presignedUrlResponse = await fetch(
        `${NOSH_DASHBOARDS_BASE_URL}/presigned-url?bucket=admin-dashboard-flow&key=cookings_prod_scanned.json`,
        {
          method: "GET",
          headers: {
            "x-api-key": NOSH_DASHBOARDS_API_KEY,
          },
        }
      );
      if (!presignedUrlResponse.ok) {
        throw new Error("Failed to fetch pre-signed URL");
      }

      const url = await presignedUrlResponse.json();
      const response = await fetch(url);

      if (!response.ok) {
        throw new Error("Failed to fetch data from S3");
      }

      const cookingsData = await response.json();
      setCookings(cookingsData);
    } catch (error) {
      console.error("Error fetching cookings:", error);
      // Fallback to fetching from the API if needed
      const apiUrl = `${NOSH_DASHBOARDS_BASE_URL}/all-cookings-prod`;
      try {
        const apiResponse = await fetch(apiUrl, {
          method: "GET",
          headers: {
            "x-api-key": NOSH_DASHBOARDS_API_KEY,
          },
        });
        if (!apiResponse.ok) {
          throw new Error("Failed to fetch from API");
        }
        const apiData = await apiResponse.json();
        setCookings(apiData);
      } catch (apiError) {
        console.error("Error fetching cookings from API:", apiError);
      }
    }
  };

  const fetchFeedbackData = async () => {
    const apiUrl = `${NOSH_DASHBOARDS_BASE_URL}/all-feedbacks-prod`;
    try {
      const response = await fetch(apiUrl, {
        method: "GET",
        headers: {
          "x-api-key": NOSH_DASHBOARDS_API_KEY,
        },
      });
      const data = await response.json();
      setFeedbacks(data);
    } catch (error) {
      console.error("Error fetching feedbacks:", error);
    }
  };

  const fetchDishesData = async () => {
    const apiUrl = `${NOSH_DASHBOARDS_BASE_URL}/all-dishes/info`;
    try {
      const response = await fetch(apiUrl, {
        method: "GET",
        headers: {
          "x-api-key": NOSH_DASHBOARDS_API_KEY,
        },
      });
      const data = await response.json();
      setDishes(data);
    } catch (error) {
      console.error("Error fetching feedbacks:", error);
    }
  };

  const login = (userData) => {
    console.log(userData);
    const { attributes, loginType } = userData;
    localStorage.setItem("user", attributes.email);
    localStorage.setItem("name", attributes.name);
    localStorage.setItem("isLoggedInCRM", true);
    localStorage.setItem("loginType", loginType);
    setIsLoggedInCRM(true);
    console.log("------------user login type------------", loginType);
    if (loginType === "employee") {
      window.location.href = "/employee";
    } else {
      window.location.href = "/home";
    }
  };

  return (
    <div>
      {location.pathname !== "/login" && <Navbar loginType={loginType} />}
      <OfflineIndicator />
      <WebSocketComponent setCookings={setCookings} />
      <Routes>
        <Route path="/login" element={<LoginPage login={login} />} />
        <Route path="/" element={<ProtectedRoutes />}>
          {loginType === "service" ? (
            <>
              <Route path="/" element={<ServiceHome cookings={cookings} />} />
              <Route
                path="/home"
                element={<ServiceHome cookings={cookings} />}
              />
              <Route
                path="/serviceHome"
                element={<ServiceHome cookings={cookings} />}
              />
            </>
          ) : loginType === "employee" ? (
            <>
              <Route path="/" element={<EmployeeHome cookings={cookings} />} />
              <Route
                path="/employee"
                element={<EmployeeHome cookings={cookings} />}
              />
            </>
          ) : loginType === "diagnosis" ? (
            <>
              <Route path="/" element={<DiagnosisHome cookings={cookings} />} />
              <Route
                path="/home"
                element={<DiagnosisHome cookings={cookings} />}
              />
              <Route
                path="/diagnosisHome"
                element={<DiagnosisHome cookings={cookings} />}
              />
            </>
          ) : (
            <>
              <Route path="/" element={<Home cookings={cookings} />} />
              <Route path="/home" element={<Home cookings={cookings} />} />
            </>
          )}

          {canAccess(loginType, "cookings") ? (
            <Route
              path="/cookings"
              element={<Cookings cookings={cookings} />}
            />
          ) : (
            <Route
              path="/cookings"
              element={
                <MessageBox type="error" message={UNAUTHORIZED_MESSAGE} />
              }
            />
          )}

          {canAccess(loginType, "devices") ? (
            <>
              <Route
                path="/devices"
                element={<Devices cookings={cookings} />}
              />
              <Route
                path="/devices/:noshId/:userId"
                element={<Devices cookings={cookings} />}
              />
            </>
          ) : (
            <Route
              path="/devices"
              element={
                <MessageBox type="error" message={UNAUTHORIZED_MESSAGE} />
              }
            />
          )}

          {canAccess(loginType, "errors") ? (
            <Route path="/errors" element={<Errors cookings={cookings} />} />
          ) : (
            <Route
              path="/errors"
              element={
                <MessageBox type="error" message={UNAUTHORIZED_MESSAGE} />
              }
            />
          )}

          {canAccess(loginType, "serviceHome") ? (
            <Route
              path="/serviceHome"
              element={<ServiceHome cookings={cookings} />}
            />
          ) : (
            <Route
              path="/serviceHome"
              element={
                <MessageBox type="error" message={UNAUTHORIZED_MESSAGE} />
              }
            />
          )}

          {canAccess(loginType, "replacement") ? (
            <Route
              path="/replacement"
              element={<ReplacementRequests cookings={cookings} />}
            />
          ) : (
            <Route
              path="/replacement"
              element={
                <MessageBox type="error" message={UNAUTHORIZED_MESSAGE} />
              }
            />
          )}

          {canAccess(loginType, "analytics") ? (
            <Route
              path="/analytics"
              element={
                <Analytics
                  cookings={cookings}
                  feedbacks={feedbacks}
                  dishes={dishes}
                />
              }
            />
          ) : (
            <Route
              path="/analytics"
              element={
                <MessageBox type="error" message={UNAUTHORIZED_MESSAGE} />
              }
            />
          )}

          {canAccess(loginType, "deviceStatus") ? (
            <Route path="/deviceStatus" element={<DeviceStatusPage />} />
          ) : (
            <Route
              path="/deviceStatus"
              element={
                <MessageBox type="error" message={UNAUTHORIZED_MESSAGE} />
              }
            />
          )}

          {canAccess(loginType, "inventory") ? (
            <Route path="/inventory" element={<Inventory />} />
          ) : (
            <Route
              path="/inventory"
              element={
                <MessageBox type="error" message={UNAUTHORIZED_MESSAGE} />
              }
            />
          )}
        </Route>
      </Routes>
    </div>
  );
}

export default App;
