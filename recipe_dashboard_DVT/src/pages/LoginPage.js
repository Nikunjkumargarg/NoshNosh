import React, { useState } from "react";
import "../styles/LoginPage.css";
import { Auth } from 'aws-amplify';
import { API_BASE_URL_PRODUCTION } from '../data/constants';

const LoginPage = ({ login }) => {
    const [name, setName] = useState("");
    const [email, setEmail] = useState("@euphotic.io");
    const [password, setPassword] = useState("");
    const [loginTypeRecipe, setLoginTypeRecipe] = useState("production");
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
        let data;
        try {
            const fetchedRoles = await fetch(`${API_BASE_URL_PRODUCTION}/roles-crm?email=${email}`);
            if (!fetchedRoles.ok) {
                if (fetchedRoles.status === 404) {
                    throw new Error('Not authorised to access dashboard');
                } else {
                    throw new Error('Failed to fetch roles');
                }
            }
            data = await fetchedRoles.json();
        } catch (error) {
            console.error('Error fetching roles:', error);
            setErrorMessage(error.message);
            return;
        }

        console.log("data", data);
        const validRoles = ["recipe_production", "recipe_test", "recipe_view_only", "recipe_us"];
        const roleMapping = {
            "recipe_production": "production",
            "recipe_test": "test",
            "recipe_view_only": "view-only",
            "recipe_us": "us"
        };

        const filteredRoles = data
            .filter(role => validRoles.includes(role))
            .map(role => roleMapping[role]);

        if (filteredRoles.length > 0) {
            setRoles(filteredRoles);
            setLoginTypeRecipe(filteredRoles[0]);
            setIsEmailChecked(true);
            setErrorMessage("");
        } else {
            setErrorMessage("No valid roles found for this email.");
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
                    'custom:role': loginTypeRecipe
                },
                autoSignIn: {
                    enabled: true,
                }
            });
            setIsOtpSent(true);
            setUser(user);
            console.log('Sign up successful', user);
        } catch (error) {
            if (error.code === 'UsernameExistsException') {
                setErrorMessage("User already exists.");
            } else if (error.code === 'UserLambdaValidationException') {
                setErrorMessage("Email is not in the domain euphotic.io")
            } else if (error.code === 'InvalidPasswordException') {
                setErrorMessage("Password does not meet the requirements. It should have a lowercase, uppercase, numeric and special character.");
            } else {
                setErrorMessage("Error signing up: " + error.message);
            }
            console.error('Error signing up', error);
        }
    };

    const handleConfirmSignUp = async (e) => {
        e.preventDefault();
        setErrorMessage("");
        try {
            await Auth.confirmSignUp(email, otp);
            console.log('Sign up confirmed');

            const user = await Auth.signIn(email, password);
            console.log('Sign in successful', user);
            
            setUser(user);
            login({ attributes: user.attributes, loginTypeRecipe });
            setIsOtpSent(false);
            setIsSignUp(false);
        } catch (error) {
            setErrorMessage("Error confirming sign up: " + error.message);
            console.error('Error confirming sign up', error);
        }
    };

    const handleSignIn = async (e) => {
        e.preventDefault();
        setErrorMessage("");
        try {
            const user = await Auth.signIn(email, password);
            console.log('Sign in successful', user);
            setUser(user);
            login({ attributes: user.attributes, loginTypeRecipe });
        } catch (error) {
            if (error.code === 'NotAuthorizedException') {
                setErrorMessage("Incorrect email or password.");
            } else if (error.code === 'UserNotFoundException') {
                setErrorMessage("User does not exist.");
            } else if (error.code === 'InvalidParameterException') {
                setErrorMessage("Password can't be empty.");
            } else {
                setErrorMessage("Error signing in: " + error.message);
            }
            console.error('Error signing in', error);
        }
    };

    const handleForgotPassword = async (e) => {
        e.preventDefault();
        setErrorMessage("");
        try {
            await Auth.forgotPassword(email);
            setIsPasswordResetCodeSent(true);
            console.log('Password reset code sent');
        } catch (error) {
            setErrorMessage("Error sending password reset code: " + error.message);
            console.error('Error sending password reset code', error);
        }
    };

    const handleResetPassword = async (e) => {
        e.preventDefault();
        setErrorMessage("");
        try {
            await Auth.forgotPasswordSubmit(email, resetCode, newPassword);
            console.log('Password reset successful');
            window.alert('Password reset successful');
            setIsPasswordResetCodeSent(false);
            setIsForgotPassword(false);
        } catch (error) {
            setErrorMessage("Error resetting password: " + error.message);
            console.error('Error resetting password', error);
        }
    };

    const toggleForgotPassword = () => {
        setIsForgotPassword(!isForgotPassword);
        setIsSignUp(false);
        setErrorMessage("");
    };

    return (
        <div className="login-page">
            <div className="login-form">
                {isForgotPassword ? 
                    <div className="title">Forgot Password</div>
                    : 
                    <div className="slider-container">
                        <button className={`slider-button ${!isSignUp ? "active" : ""}`} onClick={() => setIsSignUp(false)}>
                            Log In
                        </button>
                        <button className={`slider-button ${isSignUp ? "active" : ""}`} onClick={() => setIsSignUp(true)}>
                            Sign Up
                        </button>
                    </div>
                }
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
                    </>
                )}
                {(isForgotPassword || !isEmailChecked) &&  (
                    <input
                        className="login-input"
                        type="email"
                        placeholder="Email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        autoFocus
                    />
                )}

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

                {
                    isEmailChecked && !isForgotPassword && (
                        <div className="login-modes">
                            {roles.map((role) => (
                                <button
                                    key={role}
                                    className={`mode-button ${loginTypeRecipe === role ? "active" : ""}`}
                                    onClick={() => setLoginTypeRecipe(role)}
                                >
                                    {role === "us" ? "US" : role.charAt(0).toUpperCase() + role.slice(1)}
                                </button>
                            ))}
                        </div>
                    )
                }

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
                                <input
                                    className="login-input"
                                    type="password"
                                    placeholder="New Password"
                                    value={newPassword}
                                    onChange={(e) => setNewPassword(e.target.value)}
                                />
                                <br />
                                <button className={`LoginPageButton`} onClick={handleResetPassword}>
                                    Reset Password
                                </button>
                            </>
                        ) : (
                            <button className={`LoginPageButton`} onClick={handleForgotPassword}>
                                Send Reset Code
                            </button>
                        )}
                    </>
                ) : (
                    isEmailChecked ? <button className={`LoginPageButton`} onClick={isSignUp ? handleSignUp : handleSignIn}>
                        {isSignUp ? 'Sign Up' : 'Log In'}
                    </button> : <button className={`LoginPageButton`} onClick={handleEmailSubmit}>Next</button>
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
