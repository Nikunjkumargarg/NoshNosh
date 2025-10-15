import React, { useState } from "react";
import Sidebar from "../components/Sidebar";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import "../styles/ScriptsPage.css";
import { dynamoDB, cognito_client } from "../App";

const USER_POOL_ID = 'ap-south-1_jvyEjtkKf';

const NoshScriptsPage = () => {
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [noshId, setNoshId] = useState("9rt9");
    const [inputType, setInputType] = useState("noshId");
    const [inputText, setInputText] = useState("");
    const [noshData, setNoshData] = useState(null);
    const [checkStage, setCheckStage] = useState(false);

    const scripts = [
        { name: "Delete Active Nosh (TO BE IMPLEMENTED)", id: "delete-active-nosh" },
    ];

    const handleScriptClick = (script) => {
        if (script.id === "delete-active-nosh") {
            console.log("Deleting active nosh...");
            // setIsModalOpen(true);
        }
    };

    const handleNoshStatus = async () => {
        if (inputType === "phone") {
            const phoneNumber = inputText;
            console.log("Phone number entered:", phoneNumber);
            if (phoneNumber.length === 0) {
                alert("Please enter a valid phone number");
                return;
            }

            try {
                const user = await cognito_client.adminGetUser({
                    UserPoolId: USER_POOL_ID,
                    Username: "+91" + phoneNumber
                }).promise();
                console.log(user);

                if (user) {
                    var params = {
                        TableName: "Nosh",
                        IndexName: "User",
                        KeyConditionExpression: "GSIPK = :userId AND GSISK = :sk",
                        ExpressionAttributeValues: {
                            ":userId": user.Username,
                            ":sk": "active#" + user.Username
                        },
                    };
                    dynamoDB.query(params, function (err, data) {
                        if (err) {
                            console.error("Error fetching nosh data:", err);
                            window.alert("Error fetching nosh data.");
                        } else {
                            console.log(data);
                            if (data.Items.length > 0) {
                                const activeData = data.Items[0];
                                activeData.userData = {
                                    phone: user.UserAttributes.find(attr => attr.Name === 'phone_number')?.Value,
                                    name: user.UserAttributes.find(attr => attr.Name === 'name')?.Value,
                                    userId: user.Username
                                };
                                console.log(activeData);
                                setNoshData(activeData);
                                setCheckStage(true);
                            }
                            else {
                                window.alert("No active nosh found for this phone number");
                            }
                        }
                    });
                }
                else {
                    window.alert("User not found for this phone number");
                }
            } 
            catch (error) {
                window.alert("Error fetching data:", error);
                console.error("Error fetching data:", error);
            }
        }

        else {
            const currentNoshId = inputText;
            console.log("Nosh ID entered:", currentNoshId);
            if (currentNoshId.length === 0) {
                alert("Please enter a valid nosh ID");
                return;
            }

            try {
                const data = await dynamoDB.get({
                    TableName: "Nosh",
                    Key: {
                        PK: "active",
                        SK: "active#" + currentNoshId
                    }
                }).promise();

                console.log(data);
                let activeData = data.Item;
                if (data.Item) {
                    const response = await cognito_client.listUsers({
                        UserPoolId: USER_POOL_ID,
                        Filter: `username="${activeData.PrimaryUserID}"`
                    }).promise();
                    console.log(response);

                    if (response.Users && response.Users.length > 0) {
                        const user = response.Users[0];
                        activeData.userData = {
                            phone: user.Attributes.find(attr => attr.Name === 'phone_number')?.Value,
                            name: user.Attributes.find(attr => attr.Name === 'name')?.Value,
                            userId: user.Username
                        };
                    } else {
                        // window.alert("User not found in Cognito");
                        return;
                    }
                    console.log(activeData);
                    setNoshData(activeData);
                    setCheckStage(true);
                } else {
                    window.alert("Entered Nosh ID is either not found or not active");
                }
            } catch (error) {
                window.alert("Error fetching data:", error);
                console.error("Error fetching data:", error);
            }
        }
    };

    const handleModalCancel = () => {
        setIsModalOpen(false);
        setCheckStage(false);
        setNoshData(null);
        setNoshId("9rt9");
    };

    const handleDeactivateNosh = async () => {
        try {
            console.log("Deleting nosh", noshId);
            // await dynamoDB.delete({
            //     TableName: "Nosh",
            //     Key: {
            //         PK: "active",
            //         SK: "active#" + noshId
            //     }
            // }).promise();
            // console.log("Nosh deactivated successfully.");
            // window.alert("Nosh deactivated successfully.");
            // handleModalCancel();
        } catch (error) {
            console.error("Error deactivating nosh:", error);
            window.alert("Failed to deactivate nosh.");
        }
    };

    return (
        <div className="scripts-page">
            <Sidebar />
            <Navbar />
            <div className="content">
                <div className="assets">
                    <div className="scripts-container">
                        {scripts.map((script, index) => (
                            <div key={index} className="script-box" onClick={() => handleScriptClick(script)}>
                                <p className={`script-name`}>
                                    {script.name}
                                </p>
                            </div>
                        ))}
                    </div>
                </div>
            </div>
            <Footer />

            {isModalOpen && (
                <div className="modal">
                    <div className="modal-content">
                        <h2>Enter Nosh ID or phone number</h2>
                        <div className="input-container">
                            <div className="toggle-buttons">
                                <button 
                                    type="button" 
                                    className={`toggle-button ${inputType === "phone" ? "active" : ""}`} 
                                    onClick={() => setInputType("phone")}
                                    disabled={checkStage}
                                >
                                    Phone Number
                                </button>
                                <button 
                                    type="button" 
                                    className={`toggle-button ${inputType === "noshId" ? "active" : ""}`} 
                                    onClick={() => setInputType("noshId")}
                                    disabled={checkStage}
                                >
                                    Nosh ID
                                </button>
                            </div>

                            <input
                                type="text"
                                value={inputText}
                                onChange={(e) => setInputText(e.target.value)}
                                required
                                autoFocus
                                disabled={checkStage}
                                placeholder={inputType === "phone" ? "Enter phone number" : "Enter Nosh ID"}
                                onKeyDown={(e) => {
                                    if (e.key === "Escape") {
                                        handleModalCancel();
                                    }
                                }}
                            />
                        </div>
                        {checkStage && noshData.IsActive ? (
                            <>
                                <p>Nosh is active</p>
                                <p>Nosh ID: {noshData.SK.replace("active#", "")}</p>
                                <p>User ID: {noshData.PrimaryUserID}</p>
                                <p>Name: {noshData.userData.name}</p>
                                <p>Phone: {noshData.userData.phone}</p>
                            </>
                        ) : null}
                        {!checkStage ? (
                            <button onClick={handleNoshStatus} className="modal-button">
                                Check Nosh
                            </button>
                        ) : (
                            <button onClick={handleDeactivateNosh} className="modal-button">
                                Deactivate Nosh
                            </button>
                        )}

                        <button onClick={handleModalCancel} className="modal-button">
                            Cancel
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
};

export default NoshScriptsPage;
