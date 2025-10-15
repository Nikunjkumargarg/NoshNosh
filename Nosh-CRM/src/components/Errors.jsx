import React, { useEffect, useState } from "react";
import { NOSH_DASHBOARDS_API_KEY, NOSH_DASHBOARDS_BASE_URL } from '../config/apiConfig';
import "../styles/Errors.css";
import ErrorSearch from "./ErrorSearch";

const ErrorApprovalPopup = ({ error, onClose, onSubmit }) => {
    const [errorCode, setErrorCode] = useState("");
    const [solution, setSolution] = useState("");

    const handleSubmit = () => {
        onSubmit({
            ...error,
            errorCode,
            solution,
            status: "approved",
            approvedOn: `${Math.floor(Date.now() / 1000)}`,
        });
    };

    return (
        <div className="popup-overlay">
            <div className="popup-form">
                <button className="close-button" onClick={onClose}>×</button>
                <h2>Approve Error</h2>
                <div className="form-field">
                    <label>Title</label>
                    <input
                        type="text"
                        value={error.title}
                        disabled
                        placeholder="Enter new error code"
                    />
                </div>
                <div className="form-field">
                    <label>Description</label>
                    <textarea
                        type="text"
                        value={error.description}
                        disabled
                        placeholder="Enter new error code"
                        rows={4}
                    />
                </div>
                <div className="form-field">
                    <input
                        type="text"
                        value={errorCode}
                        onChange={(e) => setErrorCode(e.target.value)}
                        placeholder="Enter new error code"
                    />
                </div>
                <div className="form-field">
                    <textarea
                        type="text"
                        value={solution}
                        onChange={(e) => setSolution(e.target.value)}
                        required
                        rows={4}
                        placeholder="Give a solution...."
                    />
                </div>
                <button onClick={handleSubmit} className="submit-button">Submit</button>
            </div>
        </div>
    );
};

const Errors = () => {
    const [deviceErrors, setDeviceErrors] = useState([]);
    const [selectedError, setSelectedError] = useState(null);
    const [showSearchPopup, setShowSearchPopup] = useState(false);
    const [selectedCooking, setSelectedCooking] = useState(null);
    const [currentError, setCurrentError] = useState(null);
    const deviceErrorsURL = "https://fls8oe8xp7.execute-api.ap-south-1.amazonaws.com/dev/device_errors";

    useEffect(() => {
        fetch(`${NOSH_DASHBOARDS_BASE_URL}/device-errors?status=pending`, {
            method: "GET",
            headers: {
                "x-api-key": NOSH_DASHBOARDS_API_KEY,
            },
        })
            .then((response) => response.json())
            .then((data) => {
                console.log(data);
                setDeviceErrors(data);
            })
            .catch((error) => {
                console.error(error);
            });
    }, []);

    const fetchCookingData = async (user_id, cooking_id) => {
        try {
            const response = await fetch(`${NOSH_DASHBOARDS_BASE_URL}/cooking?userId=${encodeURIComponent(user_id)}&cookingId=${encodeURIComponent(cooking_id)}`, {
                method: "GET",
                headers: {
                    "x-api-key": NOSH_DASHBOARDS_API_KEY,
                },
            });
    
            if (!response.ok) {
                console.log(`HTTP error ${response.status}`);
                window.alert("Error fetching cooking data");
                throw new Error("Error fetching cooking data");
            }
    
            const cookingData = await response.json();
            console.log("cookingData", cookingData[0])
            if (!cookingData || cookingData.length === 0) {
                console.log("Cooking data not found");
                window.alert("Cooking data not found");
                throw new Error("Cooking data not found");
            }
            
            return cookingData;

        } catch (error) {
            console.error("Error fetching cooking data:", error);
        }
    };

    const handleErrorApproval = (error) => {
        if (error.status === "approved") {
            window.alert("Error already approved");
            console.log("Error already approved");
            return;
        }

        setSelectedError(error);
    };

    const handleApproveSubmit = (error) => {
        console.log(error);
        const cooking_id = error.assosiatedCooking;
        const user_id = error.assosiatedUser;
           
        fetchCookingData(user_id, cooking_id)
        .then((cookingData) => {
            if (!cookingData || cookingData.length === 0) {
                console.log("Cooking data not found");
                window.alert("Cooking data not found");
                throw new Error("Cooking data not found");
            }
    
            const cooking = cookingData[0];
            console.log(cooking);
    
            const updated_cooking = {
                ...cooking,
                cookingError: cooking.cookingError ? cooking.cookingError.replace(`TEMP#${error.errorID}`, error.errorCode) : "",
            };
    
            console.log(updated_cooking);
            
            return fetch(`${NOSH_DASHBOARDS_BASE_URL}/cooking`, {
                method: "PATCH",
                headers: {
                    "x-api-key": NOSH_DASHBOARDS_API_KEY,
                    "Content-Type": "application/json",
                },
                body: JSON.stringify(updated_cooking),
            });
        })
        .then((response) => {
            if (!response.ok) {
                console.log(`HTTP error ${response.status}`);
                window.alert("Error updating cooking data");
                throw new Error("Error updating cooking");
            }
            return response.json();
        })
        .then((data) => {
            console.log(data);
            console.log("Cooking updated");
    
            const updatedError = {
                ...error,
                status: "approved",
                approvedOn: `${Math.floor(Date.now() / 1000)}`,
            };
    
            return fetch(deviceErrorsURL, {
                method: "PATCH",
                headers: {
                    "x-api-key": NOSH_DASHBOARDS_API_KEY,
                    "Content-Type": "application/json",
                },
                body: JSON.stringify(updatedError),
            });
        })
        .then((response) => {
            if (!response.ok) {
                console.log(`HTTP error ${response.status}`);
                window.alert("Error approving error");
                throw new Error("Error approving error");
            }
            return response.json();
        })
        .then((data) => {
            console.log(data);
            console.log("Error approved");
            setSelectedError(null);
            setDeviceErrors((prevErrors) =>
                prevErrors.map((err) =>
                    err.errorID === error.errorID ? { ...err, status: "approved" } : err
                )
            );
        })
        .catch((error) => {
            console.error("Error handling approve submit:", error);
        });
    };
        
    const handleMarkAsRedundant = (error) => {
        setCurrentError(error);
        fetchCookingData(error.assosiatedUser, error.assosiatedCooking)
        .then((cookingData) => {
            console.log("cook" , cookingData)
            if (!cookingData || cookingData.length === 0) {
                console.log("Cooking data not found");
                window.alert("Cooking data not found");
                throw new Error("Cooking data not found");
            }
            setSelectedCooking(cookingData[0]);
            setShowSearchPopup(true);
        })
        .catch((error) => {
            console.error("Error fetching cooking data:", error);
        });
    };

    const handleRedundantErrorConfirmation = (selectedExistingError) => {
        if (!currentError || !selectedCooking) {
            console.error("No current error or cooking data selected");
            window.alert("No error or cooking data available for update");
            setShowSearchPopup(false);
            return;
        }

        const updatedError = {
            ...currentError,
            status: "redundant",
            errorCode: selectedExistingError.errorCode,
            approvedOn: `${Math.floor(Date.now() / 1000)}`,
        };

        const updatedCooking = {
            ...selectedCooking,
            cookingError: selectedCooking.cookingError ? selectedCooking.cookingError.replace(`TEMP#${currentError.errorID}`, selectedExistingError.errorCode) : "",
        };

        fetch(deviceErrorsURL, {
            method: "PATCH",
            headers: {
                "x-api-key": NOSH_DASHBOARDS_API_KEY,
                "Content-Type": "application/json",
            },
            body: JSON.stringify(updatedError),
        })
        .then((response) => {
            if (!response.ok) {
                throw new Error("Error updating error");
            }
            return response.json();
        })
        .then(() => {
            return fetch(`${NOSH_DASHBOARDS_BASE_URL}/cooking`, {
                method: "PATCH",
                headers: {
                    "x-api-key": NOSH_DASHBOARDS_API_KEY,
                    "Content-Type": "application/json",
                },
                body: JSON.stringify(updatedCooking),
            });
        })
        .then((response) => {
            if (!response.ok) {
                throw new Error("Error updating cooking");
            }
            return response.json();
        })
        .then(() => {
            setDeviceErrors((prevErrors) =>
                prevErrors.map((err) =>
                    err.errorID === currentError.errorID 
                        ? { ...err, status: "redundant", errorCode: selectedExistingError.errorCode } // Use errorCode here
                        : err
                )
            );
            setShowSearchPopup(false);
            setCurrentError(null);
            setSelectedCooking(null);
        })
        .catch((error) => {
            console.error("Error handling redundant error confirmation:", error);
            window.alert("Error updating data");
        });
    };

    return (
        <div>
            <div className="table-container">
                <h1>Errors (pending)</h1>
                <table>
                    <thead>
                        <tr>
                            <th>Date & Time</th>
                            <th>Title</th>
                            <th>Error Description</th>
                            <th>Team</th>
                            <th>Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        {deviceErrors.map((error) => (
                            <tr key={error.errorID}>
                                <td>{new Date(error.timestamp * 1000).toLocaleString()}</td>
                                <td>{error.title}</td>
                                <td>{error.description}</td>
                                <td>{error.team}</td>
                                <td>
                                    <div className="buttons-container">
                                        <button 
                                            className="table-button" 
                                        onClick={() => handleErrorApproval(error)} 
                                        disabled={error.status!=="pending"}>
                                                Approve
                                        </button>
                                        <button 
                                            className="table-button" 
                                        onClick={() => handleMarkAsRedundant(error)}
                                        disabled={error.status!=="pending"}>
                                            Redundant
                                        </button>
                                    </div>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
            {selectedError && (
                <ErrorApprovalPopup
                    error={selectedError}
                    onClose={() => setSelectedError(null)}
                    onSubmit={handleApproveSubmit}
                />
            )}
            {showSearchPopup && (
                <div className="popup-overlay">
                    <div className="popup-form">
                        <button className="close-button" onClick={() => setShowSearchPopup(false)}>×</button>
                        <h2>Select Existing Error</h2>
                        <ErrorSearch onErrorSelect={handleRedundantErrorConfirmation} />
                    </div>
                </div>
            )}
        </div>
    );
};

export default Errors;
