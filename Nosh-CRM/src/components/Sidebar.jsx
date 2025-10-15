import React from "react";
import { useState } from "react";
import '../styles/Sidebar.css';

const Sidebar = ({ user, onClose, error}) => {
    const [isCopied, setIsCopied] = useState(false);
    const copyToClipboard = () => {
        const tempInput = document.createElement('input');   // Create a temporary element (input) to hold the value
        tempInput.value = user.UserID;
        document.body.appendChild(tempInput);      // Append the input to the document    

        tempInput.select();       // Select and copy the value
        document.execCommand('copy');
        setIsCopied(true);

        document.body.removeChild(tempInput);    // Remove the temporary input

        setTimeout(() => {
            setIsCopied(false);
        }, 2000);
    };
    
    console.log("user" ,user)
    return (
        <div className="sidebar">
            <div className="sidebar-header">
                <h2 style={{marginLeft:"20px"}}>User Details</h2>
                <button onClick={onClose}>✖</button>
            </div>
            <div className="sidebar-content">
                {error ? (
                    <p className="error">{error}</p>
                ) : (
                    <>
                        <span onClick={copyToClipboard} style={{ cursor: 'pointer', marginLeft:10 }}>
                            <p><strong>UserID </strong> {!isCopied ? ' 📋' : '✔️'}
                                <br/>{user.UserID} 
                            </p>
                        </span>
                        <p><strong>Name:</strong> {user.Username}</p>
                        <p><strong>Phone Number:</strong> {user.LoginID}</p>

                        {user.noshData ? 
                            <>
                                <p><strong>Linked Nosh ID:</strong> {user.noshData.noshId}</p>
                                <p><strong>Registered On:</strong> {new Date(user.noshData.registeredOn * 1000).toLocaleString()}</p>
                            </>
                            :
                            <p><strong>No linked device found</strong></p>
                        }

                        <br/>
                        <h3>User customized Levels</h3>
                        <table>
                            <thead>
                                <tr>
                                    <th>Customisation</th>
                                    <th>Level</th>
                                </tr>
                            </thead>
                            <tbody>
                                {Object.entries(user.userDietData.Levels).map(([name, value]) => (
                                    <tr key={name}>
                                        <td>{name}</td>
                                        <td>{value}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>

                        {/* <p><strong>Regions:</strong> {user.userDietData.Regions.join(', ')}</p> */}
                        <p><strong>Servings:</strong> {user.userDietData.Servings}</p>
                        {/* <p><strong>Diet:</strong> {user.userDietData.Diet}</p> */}
                        <p><strong>Allergens:</strong> {user.userDietData.Allergens.length>0 ? user.userDietData.Allergens.join(', ') : "None"}</p>
                        {/* <p><strong>Meal Timings:</strong> {JSON.stringify(user.userDietData.MealTimings)}</p> */}
                        
                        <br/>
                        <h3>Data out of 1000 cookings</h3>
                        <p><strong>Total Cookings:</strong> {user.totalCookings}</p>
                        <p><strong>Total Manual Cookings:</strong> {user.manualCooking}</p>
                        <p><strong>Completed Cookings:</strong> {user.completedCount}</p>
                        <p><strong>Cookings with Errors:</strong> {user.errorCount}</p>

                        <br/>
                        <h3>Most frequent errors</h3>
                        {(user.sortedErrors.length !== 0) ? 
                            <table>
                                <thead>
                                    <tr>
                                        <th>Error Name</th>
                                        <th>Count</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {user.sortedErrors.map((error, index) => (
                                        <tr key={index}>
                                            <td>{error.name}</td>
                                            <td>{error.count}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                            :
                            <p>No errors yet</p>
                        }

                        <br/>
                        <h3>Top Three Most Cooked Dishes</h3>
                        <table>
                            <thead>
                                <tr>
                                    <th>Dish Name</th>
                                    <th>Cookings</th>
                                </tr>
                            </thead>
                            <tbody>
                                {user.topDishes.map((dish, index) => (
                                    <tr key={index}>
                                        <td>{dish.dishName}</td>
                                        <td>{dish.numOfCookings}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>

                        <br/>
                        <h3>Total Feedback Data</h3>
                        <p><strong>Total Feedback:</strong> {user.totalFeedback}</p>
                        <p><strong>Avg Cooking Experience:</strong> {user.avgCookingExperience}</p>
                        <p><strong>Avg Taste Rating:</strong> {user.avgOverallTaste}</p>
                    </>                
                )
            }
        </div>
    </div>
);
}

export default Sidebar;