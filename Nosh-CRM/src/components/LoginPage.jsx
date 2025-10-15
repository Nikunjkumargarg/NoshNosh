import React, { useState } from "react";
import Lottie from "react-lottie";
import "../styles/LoginPage.css";
import { Auth } from "aws-amplify";
import HomeRepairServiceIcon from "@mui/icons-material/HomeRepairService";
import SupportIcon from "@mui/icons-material/SupportAgent";
import PersonIcon from "@mui/icons-material/Person";
import AdminPanelSettingsIcon from "@mui/icons-material/AdminPanelSettings";
import DiagnosisIcon from "@mui/icons-material/SupportAgent";
import animationDataService from "../assets/service.json";
import animationDataSupport from "../assets/support.json";
import animationDataAdmin from "../assets/admin.json";
import animationDataEmployee from "../assets/employee.json";
import {
  NOSH_DASHBOARDS_API_KEY,
  NOSH_DASHBOARDS_BASE_URL,
} from "../config/apiConfig";

const LoginPage = ({ login }) => {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("@euphotic.io");
  const [password, setPassword] = useState("");
  const [loginType, setLoginType] = useState("support");
  const [animationHidden, setAnimationHidden] = useState(false);
  const [isSignUp, setIsSignUp] = useState(false);
  const [otp, setOtp] = useState("");
  const [isOtpSent, setIsOtpSent] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [isForgotPassword, setIsForgotPassword] = useState(false);
  const [isPasswordResetCodeSent, setIsPasswordResetCodeSent] = useState(false);
  const [resetCode, setResetCode] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [user, setUser] = useState(null);
  const [roles, setRoles] = useState([]);
  const [isEmailChecked, setIsEmailChecked] = useState(false);

  const handleEmailSubmit = async (e) => {
    e.preventDefault();
    console.log("email", email);
    const fetchedRoles = await fetch(
      `${NOSH_DASHBOARDS_BASE_URL}/roles-crm?email=${email}`
    );
    const data = await fetchedRoles.json();

    console.log("data", data);
    if (data.length > 0) {
      setRoles(data);
      setLoginType(data[0]);
      setIsEmailChecked(true);
      setErrorMessage("");
    } else {
      setErrorMessage("No roles found for this email.");
      setIsEmailChecked(false);
    }
  };

  const handleSignUp = async (e) => {
    e.preventDefault();
    setErrorMessage("");
    try {
      const { user } = await Auth.signUp({
        username: email,
        password,
        attributes: {
          email,
          name,
          "custom:role": loginType,
        },
        autoSignIn: {
          enabled: true,
        },
      });
      setIsOtpSent(true);
      setUser(user);
      console.log("Sign up successful", user);
    } catch (error) {
      if (error.code === "UsernameExistsException") {
        setErrorMessage("User already exists.");
      } else if (error.code === "UserLambdaValidationException") {
        setErrorMessage("Email is not in the domain euphotic.io");
      } else if (error.code === "InvalidPasswordException") {
        setErrorMessage(
          "Password does not meet the requirements. It should have a lowercase, uppercase, numeric and special character."
        );
      } else {
        setErrorMessage("Error signing up: " + error.message);
      }
      console.error("Error signing up", error);
    }
  };

  const handleConfirmSignUp = async (e) => {
    e.preventDefault();
    setErrorMessage("");
    try {
      await Auth.confirmSignUp(email, otp);
      console.log("Sign up confirmed");

      const user = await Auth.signIn(email, password);
      console.log("Sign in successful", user);

      setUser(user);
      login({ attributes: user.attributes, loginType });
      setIsOtpSent(false);
      setIsSignUp(false);
    } catch (error) {
      setErrorMessage("Error confirming sign up: " + error.message);
      console.error("Error confirming sign up", error);
    }
  };

  const handleSignIn = async (e) => {
    e.preventDefault();
    setErrorMessage("");
    try {
      const user = await Auth.signIn(email, password);
      console.log("Sign in successful", user);
      setUser(user);
      login({ attributes: user.attributes, loginType });
    } catch (error) {
      if (error.code === "NotAuthorizedException") {
        setErrorMessage("Incorrect email or password.");
      } else if (error.code === "UserNotFoundException") {
        setErrorMessage("User does not exist.");
      } else if (error.code === "InvalidParameterException") {
        setErrorMessage("Password can't be empty.");
      } else {
        setErrorMessage("Error signing in: " + error.message);
      }
      console.error("Error signing in", error);
    }
  };

  const handleForgotPassword = async (e) => {
    e.preventDefault();
    setErrorMessage("");
    try {
      await Auth.forgotPassword(email);
      setIsPasswordResetCodeSent(true);
      console.log("Password reset code sent");
    } catch (error) {
      setErrorMessage("Error sending password reset code: " + error.message);
      console.error("Error sending password reset code", error);
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    setErrorMessage("");
    try {
      await Auth.forgotPasswordSubmit(email, resetCode, newPassword);
      console.log("Password reset successful");
      window.alert("Password reset successful");
      setIsPasswordResetCodeSent(false);
      setIsForgotPassword(false);
    } catch (error) {
      setErrorMessage("Error resetting password: " + error.message);
      console.error("Error resetting password", error);
    }
  };

  const handleLoginType = (type) => {
    setAnimationHidden(true);
    setTimeout(() => {
      setLoginType(type);
      setAnimationHidden(false);
    }, 300);
  };

  const toggleForgotPassword = () => {
    setIsForgotPassword(!isForgotPassword);
    setIsSignUp(false);
    setErrorMessage("");
  };

  const animationOptions = {
    loop: true,
    autoplay: true,
    animationData: {
      service: animationDataService,
      support: animationDataSupport,
      admin: animationDataAdmin,
      diagnosis: animationDataService,
      employee: animationDataEmployee,
    }[loginType],
  };

  const roleIcons = {
    support: <SupportIcon />,
    admin: <AdminPanelSettingsIcon />,
    service: <HomeRepairServiceIcon />,
    diagnosis: <DiagnosisIcon />,
    employee: <PersonIcon />,
  };

  return (
    <div className="login-page">
      <div className={`animation-container ${animationHidden ? "hide" : ""}`}>
        <Lottie options={animationOptions} />
      </div>

      <div className="login-form">
        {isForgotPassword ? (
          <div className="title">Forgot Password</div>
        ) : (
          <div className="slider-container">
            <button
              className={`slider-button ${!isSignUp ? "active" : ""}`}
              onClick={() => setIsSignUp(false)}
            >
              Log In
            </button>
            <button
              className={`slider-button ${isSignUp ? "active" : ""}`}
              onClick={() => setIsSignUp(true)}
            >
              Sign Up
            </button>
          </div>
        )}
        {/* <h1 className="title">{isForgotPassword ? 'Forgot Password' : isSignUp ? 'Sign Up' : 'Login'}</h1> */}
        {isSignUp && (
          <>
            <input
              className="login-input"
              type="text"
              placeholder="Name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength="25"
            />
            <br />
          </>
        )}
        {(isForgotPassword || !isEmailChecked) && (
          <input
            className="login-input"
            type="email"
            placeholder="Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoFocus
          />
        )}

        <br />
        {isEmailChecked && !isForgotPassword && (
          <>
            <input
              className="login-input"
              type="password"
              placeholder="Password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
            <br />
          </>
        )}

        <div className="login-modes">
          {roles.map(
            (role) =>
              roleIcons[role] && (
                <button
                  key={role}
                  className={`mode-button ${
                    loginType === role ? "active" : ""
                  }`}
                  onClick={() => handleLoginType(role)}
                >
                  {roleIcons[role]}
                  {role.charAt(0).toUpperCase() + role.slice(1)}
                </button>
              )
          )}
        </div>

        {errorMessage && <p className="error-message">{errorMessage}</p>}

        {isOtpSent ? (
          <>
            <input
              className="login-input"
              type="text"
              placeholder="OTP"
              value={otp}
              onChange={(e) => setOtp(e.target.value)}
            />
            <br />
            <button className={`LoginPageButton`} onClick={handleConfirmSignUp}>
              Confirm OTP
            </button>
          </>
        ) : isForgotPassword ? (
          <>
            {isPasswordResetCodeSent ? (
              <>
                <input
                  className="login-input"
                  type="text"
                  placeholder="Enter OTP"
                  value={resetCode}
                  onChange={(e) => setResetCode(e.target.value)}
                />
                <br />
                <input
                  className="login-input"
                  type="password"
                  placeholder="New Password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                />
                <br />
                <button
                  className={`LoginPageButton`}
                  onClick={handleResetPassword}
                >
                  Reset Password
                </button>
              </>
            ) : (
              <button
                className={`LoginPageButton`}
                onClick={handleForgotPassword}
              >
                Send Reset Code
              </button>
            )}
          </>
        ) : isEmailChecked ? (
          <button
            className={`LoginPageButton`}
            onClick={isSignUp ? handleSignUp : handleSignIn}
          >
            {isSignUp ? "Sign Up" : "Log In"}
          </button>
        ) : (
          <button className={`LoginPageButton`} onClick={handleEmailSubmit}>
            Next
          </button>
        )}

        {!isForgotPassword && (
          <button className="forgot-password" onClick={toggleForgotPassword}>
            Forgot Password?
          </button>
        )}

        {isForgotPassword && (
          <button className="forgot-password" onClick={toggleForgotPassword}>
            Back to Log In
          </button>
        )}
      </div>
    </div>
  );
};

export default LoginPage;
