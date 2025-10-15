import React from "react";
import "../styles/Spinner.css";

export default function LoadingSpinner() {
    return (
        <div className="table-container">
            <div className="spinner-container">
                <div className="loading-spinner">
                    <img
                        src={require("../assets/NoshIcon.png")}
                        alt="Loading"
                        width="350"
                        height="350"
                    />
                </div>
            </div>
        </div>
    );
}
