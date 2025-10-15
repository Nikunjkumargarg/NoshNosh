import React, { useState } from "react";
import Sidebar from "../components/Sidebar";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import "../styles/ScriptsPage.css";
import JSZip from "jszip";
import { saveAs } from "file-saver";
import { s3, dynamoDB } from "../App";

const bucket = "amplify-noshapp-dev-124225-deployment";

const DishScriptsPage = () => {
    const [disabledScript, setDisabledScript] = useState([]);
    const scripts = [
        { name: "Download Dish Images", id: "download-dish-images" },
        { name: "Download Recipes files", id: "download-recipes-files" },
        { name: "Download Info.json", id: "download-info-json" },
        { name: "Download Recipes.json", id: "download-recipes-json" },
    ];

    const handleScriptClick = async (script) => {
        console.log("Script clicked:", script);
        
        if (script.id === "download-dish-images" || script.id === "download-recipes-files") {
            setDisabledScript([...disabledScript, script.id]);
            try {
                let isTruncated = true;
                let continuationToken = null;
                let allObjects = [];

                while (isTruncated) {
                    const params = {
                        Bucket: bucket,
                        ContinuationToken: continuationToken,
                    };

                    const data = await s3.listObjectsV2(params).promise();
                    allObjects = allObjects.concat(data.Contents);
                    isTruncated = data.IsTruncated;
                    continuationToken = data.NextContinuationToken;
                }

                let filteredObjects = [];
                if (script.id === "download-dish-images") {
                    filteredObjects = allObjects.filter((obj) => {
                        const key = obj.Key;
                        return /^\d.*\.webp$/.test(key);
                    });
                } else if (script.id === "download-recipes-files") {
                    filteredObjects = allObjects.filter((obj) => {
                        const key = obj.Key;
                        return /^\d.*\.recipe$/.test(key);
                    });
                }

                console.log(filteredObjects);
                const zip = new JSZip();

                const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
                await Promise.all(
                    filteredObjects.map(async (obj, index) => {
                        const params = {
                            Bucket: bucket,
                            Key: obj.Key,
                        };
                        const data = await s3.getObject(params).promise();
                        zip.file(obj.Key, data.Body);

                        if ((index + 1) % 300 === 0) {
                            await delay(300);
                        }
                    })
                );
                const content = await zip.generateAsync({ type: "blob" });
                saveAs(content, `${script.id == "download-dish-images" ? "dish-images" : "recipes"}.zip`);

                console.log("Files downloaded and zipped successfully.");
            } catch (err) {
                console.error("Error downloading dish images:", err);
            }
            setDisabledScript(disabledScript.filter((id) => id !== script.id));
        } 
        
        else if (script.id === "download-info-json") {
            setDisabledScript([...disabledScript, script.id]);
            const response = await fetch("https://jg8v2ijd86.execute-api.ap-south-1.amazonaws.com/dev/all-dishes/info");
            const data = await response.json();
            console.log(data);

            const jsonString = JSON.stringify(data, null, 2);
            const blob = new Blob([jsonString], { type: "application/json" });
            saveAs(blob, "dish-info.json");
            setDisabledScript(disabledScript.filter((id) => id !== script.id));
        } 
        
        else if (script.id === "download-recipes-json") {
            setDisabledScript([...disabledScript, script.id]);

            var params = {
                TableName: "Dishes",
                IndexName: "Tag-index",
                KeyConditionExpression: "Tag = :tag",
                ExpressionAttributeValues: {
                    ":tag": "RECIPE",
                },
            };
            dynamoDB.query(params, function (err, data) {
                if (err) {
                    console.log("Error", err);
                    window.alert("Error downloading recipes.json");
                } else {
                    console.log("Success", data.Items);
                    const jsonString = JSON.stringify(data.Items, null, 2);
                    const blob = new Blob([jsonString], { type: "application/json" });
                    console.log(blob);
                    saveAs(blob, `recipes.json`);
                    setDisabledScript(disabledScript.filter((id) => id !== script.id));
                }
            });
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
                            <div key={index} className={`script-box ${disabledScript.includes(script.id) ? "disabled" : ""}`}>
                                <p className={`script-name`} onClick={() => handleScriptClick(script)}>
                                    {script.name}
                                </p>
                            </div>
                        ))}
                    </div>
                </div>
            </div>
            <Footer />
        </div>
    );
};

export default DishScriptsPage;
