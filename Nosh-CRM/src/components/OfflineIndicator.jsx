import React, { useState, useEffect } from "react";

const OfflineIndicator = () => {
    const [isOnline, setIsOnline] = useState(navigator.onLine);

    useEffect(() => {
        const handleOnline = () => {
            console.log("Connection restored");
            setIsOnline(true);
        };
        const handleOffline = () => {
            console.log("Connection lost");
            setIsOnline(false);
        };

        window.addEventListener("online", handleOnline);
        window.addEventListener("offline", handleOffline);

        return () => {
            window.removeEventListener("online", handleOnline);
            window.removeEventListener("offline", handleOffline);
        };
    }, [isOnline]);

    return (
        <div>
            {!isOnline && (
                <div
                    style={{
                        position: "fixed",
                        top: 0,
                        width: "100%",
                        backgroundColor: "red",
                        color: "white",
                        textAlign: "center",
                        padding: "10px",
                    }}
                >
                    You are currently offline.
                </div>
            )
            // :
            // (
            //     <div
            //         style={{
            //             position: "fixed",
            //             top: 0,
            //             width: "100%",
            //             backgroundColor: "green",
            //             color: "white",
            //             textAlign: "center",
            //             padding: "10px",
            //         }}
            //     >
            //         You came back online.
            //     </div>
            // )
        }
        </div>
    );
};

export default OfflineIndicator;
