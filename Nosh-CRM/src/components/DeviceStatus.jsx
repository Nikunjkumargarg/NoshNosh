import React, { useEffect, useState } from "react";
import { IoTDataPlaneClient, GetThingShadowCommand } from "@aws-sdk/client-iot-data-plane";
import { AWS_ACCESS_KEY_ID, AWS_SECRET_ACCESS_KEY } from "../config/apiConfig";
import { NOSH_DASHBOARDS_BASE_URL } from "../config/apiConfig";
import { Link } from "react-router-dom";
import "../styles/DeviceStatus.css";

const DeviceStatusPage = () => {
    const [deviceStatuses, setDeviceStatuses] = useState({});
    const [activeDevices, setActiveDevices] = useState([]);

    useEffect(() => {
        fetchActiveDevicesData();
    }, []);

    const fetchActiveDevicesData = () => {
        fetch(`${NOSH_DASHBOARDS_BASE_URL}/user-nosh-search`)
        .then(response => response.json())
        .then(data => {
            const filteredData = data.filter(item => item.noshId !== null)
            setActiveDevices(filteredData)}
        )
    } 

    const checkDeviceStatus = async () => {
        try {
            const client = new IoTDataPlaneClient({
                region: "ap-south-1",
                endpoint: "https://data.iot.ap-south-1.amazonaws.com",
                credentials: {
                    accessKeyId: AWS_ACCESS_KEY_ID,
                    secretAccessKey: AWS_SECRET_ACCESS_KEY,
                },
            });

            for (const activeDevice of activeDevices) {
                let deviceId = activeDevice['noshId']
                try {
                    const command = new GetThingShadowCommand({
                        thingName: deviceId,
                        shadowName: "update/accepted",
                    });

                    const response = await client.send(command);
                    const shadowData = JSON.parse(new TextDecoder().decode(response.payload));

                    // console.log(shadowData.state?.reported?.status || {})

                    const { isConnected, stage, currentStep } = shadowData.state?.reported?.status || {};
                    // console.log(`Status for ${deviceId}:`, { isConnected, stage, currentStep });

                    setDeviceStatuses((prev) => ({
                        ...prev,
                        [deviceId]: {
                            isConnected: isConnected || false,
                            stage: stage || "No stage",
                            currentStep: currentStep || "No step",
                            lastUpdated: new Date().toLocaleString(),
                        },
                    }));
                } catch (error) {
                    console.error(`Error checking status for ${deviceId}:`, error);
                    setDeviceStatuses((prev) => ({
                        ...prev,
                        [deviceId]: {
                            isConnected: false,
                            stage: "Error",
                            currentStep: "Error",
                            error: error.message,
                            lastUpdated: new Date().toLocaleString(),
                        },
                    }));
                }
            }

        } catch (error) {
            console.error("Error initializing client:", error);
        }
        console.log(deviceStatuses)
    };

    useEffect(() => {
        checkDeviceStatus();
        const interval = setInterval(checkDeviceStatus, 10000);
        return () => clearInterval(interval);
    }, [activeDevices]);

    return (
        <div className="table-container">
            <h1 className="device-title">Device Status</h1>
            <table className="device-table">
                <thead>
                    <tr>
                        {["Nosh ID", "User", "Status", "Stage", "Current Step", "Last Updated"].map(header => (
                            <th key={header} className="table-header">{header}</th>
                        ))}
                    </tr>
                </thead>
                <tbody>
                    {activeDevices
                        .sort((a, b) => {
                            const deviceA = deviceStatuses[a.noshId] || {};
                            const deviceB = deviceStatuses[b.noshId] || {};
                            return deviceB.isConnected - deviceA.isConnected;
                        })
                        .map(({userId, username, phone, noshId}) => {
                        const deviceInfo = deviceStatuses[noshId] || {};
                        return (
                            <tr
                                key={noshId} 
                                className={`device-row 
                                            ${deviceInfo.isConnected ? 'device-online' : 'device-offline'}
                                            ${deviceInfo.stage === "cooking" ? 'active-cooking' : ''}`
                                        }
                            >
                                <td className="device-cell" style={{ width: '15%' }}>
                                    <Link to={`/devices/${noshId}/${userId}`}>{noshId}</Link>
                                </td>

                                <td className="device-cell" style={{ width: '15%' }}>
                                    {username !== "" ? username : phone + " (No Name)"}
                                </td>

                                <td className="device-cell" style={{ width: '15%' }}>
                                    <span className={`device-status ${deviceInfo.isConnected ? 'status-online' : 'status-offline'}`}>
                                        {deviceInfo.isConnected ? "Online" : "Offline"}
                                    </span>
                                </td>

                                <td className="device-cell" style={{ width: '10%' }}>
                                    {deviceInfo.stage}
                                </td>

                                <td className="device-cell" style={{ width: '30%' }}>
                                    {deviceInfo.currentStep}
                                </td>

                                <td className="device-cell timestamp" style={{ width: '15%' }}>
                                    {deviceInfo.lastUpdated || "Never"}
                                </td>
                                
                                {/*                                 
                                <td className="device-cell">
                                    {deviceInfo.error && <span className="error-message">{deviceInfo.error}</span>}
                                </td> */}

                            </tr>
                        );
                    })}
                </tbody>
            </table>
        </div>
    );
};

export default DeviceStatusPage;
