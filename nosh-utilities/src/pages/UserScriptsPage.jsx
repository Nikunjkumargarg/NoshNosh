import React, { useState } from "react";
import Sidebar from "../components/Sidebar";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import "../styles/ScriptsPage.css";
import { dynamoDB } from "../App";

const UserScriptsPage = () => {
    const [disabledScript, setDisabledScript] = useState([]);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [userId, setUserId] = useState("42a62053-15c9-4404-bf2e-2531c86ea0c5");
    const [userData, setUserData] = useState(null);
    const [checkStage, setCheckStage] = useState(false);
    const [selectedScript, setSelectedScript] = useState(null);

    const scripts = [
        { name: <>Change UserName,<br /> Dev, Beta & Onboarded status</>, id: "change-user-profile" },
        // { name: "Delete User (All Rows)  (TO BE IMPLEMENTED)", id: "delete-user" },
    ];

    const handleScriptClick = (script) => {
        setSelectedScript(script.id);
        setIsModalOpen(true);
    };

    const handleCheckUser = async () => {
        console.log("User ID entered:", userId);
        if (userId.length === 0) {
            alert("Please enter a valid user ID");
            return;
        }

        try {
            var params = {
                TableName: "Users",
                Key: {
                    PK: "USER#" + userId,
                    SK: "PROFILE#" + userId
                },
            };

            dynamoDB.get(params, function (err, data) {
                if (err) {
                    console.log("Error", err);
                    window.alert("Error fetching user data.");
                } else {
                    if (data.Item) {
                        console.log("Success", data.Item);
                        setUserData(data.Item);
                        setCheckStage(true);
                    } else {
                        window.alert("User not found");
                    }
                }
            });
        } catch (error) {
            console.error("Error fetching user data:", error);
        }
    };

    const handleModalCancel = () => {
        setIsModalOpen(false);
        setCheckStage(false);
        setUserData(null);
        setUserId("42a62053-15c9-4404-bf2e-2531c86ea0c5");
        setSelectedScript(null);
    };

    const handleUserChange = (field, value) => {
        setUserData(prevData => ({
            ...prevData,
            [field]: value
        }));
    };

    const handleSubmit = async () => {
        if (!window.confirm("Are you sure you want to update the user?")) {
            return;
        }
        console.log("User data submitted:", userData);
        try {
            await dynamoDB.update({
                TableName: "Users",
                Key: {
                    PK: "USER#" + userData.UserID,
                    SK: "PROFILE#" + userData.UserID
                },
                UpdateExpression: "set Username = :username, IsDev = :isDev, IsOnboarded = :isOnboarded, IsBeta = :isBeta",
                ExpressionAttributeValues: {
                    ":username": userData.Username,
                    ":isDev": userData.IsDev,
                    ":isOnboarded": userData.IsOnboarded ? "True" : "False",
                    ":isBeta": userData.IsBeta
                }
            }).promise();

            console.log("User updated successfully");
            window.alert("User updated successfully");
        } catch (error) {
            console.error("Error updating user:", error);
        }
    };

    const handleDeleteUser = async () => {
        if (!window.confirm("Are you sure you want to delete the user?")) {
            return;
        }
        console.log("Deleting user:", userId);
        try {
            // await dynamoDB.delete({
            //     TableName: "Users",
            //     Key: {
            //         PK: "USER#" + userId,
            //         SK: "PROFILE#" + userId
            //     }
            // }).promise();

            console.log("User deleted successfully");
            window.alert("User deleted successfully");
            handleModalCancel();
        } catch (error) {
            console.error("Error deleting user:", error);
            window.alert("Failed to delete user.");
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
                            <div key={index} className={`script-box ${disabledScript.includes(script.id) ? "disabled" : ""}`} onClick={() => handleScriptClick(script)}>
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
                        <h2>Enter User ID</h2>
                        USER#
                        <input
                            type="text"
                            value={userId}
                            onChange={(e) => setUserId(e.target.value)}
                            required
                            autoFocus
                            disabled={checkStage}
                            onKeyDown={(e) => {
                                if (e.key === "Escape") {
                                    handleModalCancel();
                                }
                            }}
                        /> 
                        {checkStage && (
                            <div className="info-form">
                                <div className="form-group">
                                    <label htmlFor="username">User Name:</label>
                                    <input id="username" type="text" value={userData.Username} disabled={selectedScript === "delete-user"} onChange={(e) => handleUserChange("Username", e.target.value)} />
                                </div>
                                <div className="form-group">
                                    <label htmlFor="dev-status">Dev Status:</label>
                                    <input id="dev-status" type="checkbox" checked={userData.IsDev} disabled={selectedScript === "delete-user"} onChange={(e) => handleUserChange("IsDev", e.target.checked)} />
                                </div>
                                <div className="form-group">
                                    <label htmlFor="beta-status">Beta Status:</label>
                                    <input id="beta-status" type="checkbox" checked={userData.IsBeta} disabled={selectedScript === "delete-user"} onChange={(e) => handleUserChange("IsBeta", e.target.checked)} />
                                </div>
                                <div className="form-group">
                                    <label htmlFor="onboarded-status">Onboarded Status:</label>
                                    <input 
                                        id="onboarded-status" 
                                        type="checkbox" checked={userData.IsOnboarded} 
                                        disabled={selectedScript === "delete-user"} 
                                        onChange={(e) => handleUserChange("IsOnboarded", e.target.checked)} />
                                </div>
                                <div className="form-group">
                                    <label htmlFor="phone-number">Phone Number:</label>
                                    <input id="phone-number" type="text" value={userData.LoginID} disabled onChange={(e) => handleUserChange("PhoneNumber", e.target.value)} />
                                </div>
                            </div>
                        )}
                        {!checkStage ? (
                            <button onClick={handleCheckUser} className="modal-button">
                                Check User
                            </button>
                        ) : selectedScript === "change-user-profile" ? (
                            <button onClick={handleSubmit} className="modal-button">
                                Submit
                            </button>
                        ) : (
                            <button onClick={handleDeleteUser} className="modal-button">
                                Delete User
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

export default UserScriptsPage;
