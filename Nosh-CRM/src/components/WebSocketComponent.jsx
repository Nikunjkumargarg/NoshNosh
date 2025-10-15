import React, { useEffect, useState } from 'react';
import { NOSH_DASHBOARDS_API_KEY, NOSH_DASHBOARDS_BASE_URL } from '../config/apiConfig';

const WebSocketComponent = ({ setCookings }) => {
    const [isReady, setIsReady] = useState(false);

    useEffect(() => {
        const readyTimeout = setTimeout(() => {
            setIsReady(true);
        }, 30000);

        return () => clearTimeout(readyTimeout);
    }, []);

    useEffect(() => {
        if (!isReady) return;

        const fetchUpdates = async () => {
            try {
                const response = await fetch(`${NOSH_DASHBOARDS_BASE_URL}/sqs-updates`);
                const data = await response.json();

                console.log("sqs updates", data)
                if (data.length === 0) {
                    // console.log("No updates available");
                    return;
                }

                data.forEach(updatedCooking => {
                    if (!updatedCooking.cookingId) {
                        // Skip invalid cooking updates
                        return;
                    }

                    setCookings(prevCookings => {
                        const cookingIndex = prevCookings.findIndex(cooking => cooking.cookingId === updatedCooking.cookingId);
                        if (cookingIndex !== -1) {
                            // Update existing cooking
                            const newCookings = [...prevCookings];
                            newCookings[cookingIndex] = updatedCooking;
                            return newCookings;
                        } else {
                            // Add new cooking
                            return [...prevCookings, updatedCooking];
                        }
                    });
                });
            } catch (error) {
                console.error('Error fetching updates:', error);
            }
        };

        fetchUpdates();
        const interval = setInterval(fetchUpdates, 20000);

        return () => clearInterval(interval);
    }, [setCookings, isReady]);

    return null;
};

export default WebSocketComponent;


// import React, { useEffect, useRef } from 'react';

// const WebSocketComponent = ({ setCookings }) => {
//     const ws = useRef(null);
//     const reconnectTimeout = useRef(null);
//     const keepAliveInterval = useRef(null);
//     const reconnectAttempts = useRef(0);

//     const connect = () => {
//         if (reconnectAttempts.current > 10) {
//             console.error('Max reconnect attempts reached. Giving up.');
//             return;
//         }

//         ws.current = new WebSocket('wss://1jpvh5rd17.execute-api.ap-south-1.amazonaws.com/production/');

//         ws.current.onopen = () => {
//             console.log('Connected to WebSocket');
//             clearTimeout(reconnectTimeout.current);
//             reconnectAttempts.current = 0; // Reset reconnect attempts on successful connection
//         };

//         ws.current.onmessage = (event) => {
//             const updatedCooking = JSON.parse(event.data);
//             if (!updatedCooking.cookingId) {
//                 // Skip invalid cooking updates
//                 return;
//             }
//             setCookings((prevCookings) => {
//                 const cookingIndex = prevCookings.findIndex(cooking => cooking.cookingId === updatedCooking.cookingId);
//                 if (cookingIndex !== -1) {
//                     const newCookings = [...prevCookings];
//                     newCookings[cookingIndex] = updatedCooking;
//                     return newCookings;
//                 } else {
//                     return [...prevCookings, updatedCooking];
//                 }
//             });
//         };

//         ws.current.onclose = () => {
//             console.log('Disconnected from WebSocket');
//             scheduleReconnect();
//         };

//         ws.current.onerror = (error) => {
//             console.error('WebSocket error:', error);
//             ws.current.close();
//         };
//     };

//     const scheduleReconnect = () => {
//         const delay = Math.min(1000 * 2 ** reconnectAttempts.current, 30000); // Exponential backoff with max 30 seconds
//         reconnectTimeout.current = setTimeout(() => {
//             reconnectAttempts.current += 1;
//             connect();
//         }, delay);
//     };

//     useEffect(() => {
//         connect();

//         keepAliveInterval.current = setInterval(() => {
//             if (ws.current && ws.current.readyState === WebSocket.OPEN) {
//                 ws.current.send(JSON.stringify({ action: 'heartbeat' }));
//             }
//         }, 30000);

//         return () => {
//             clearInterval(keepAliveInterval.current);
//             clearTimeout(reconnectTimeout.current);
//             if (ws.current) {
//                 ws.current.close();
//             }
//         };
//     }, [setCookings]);

//     return null;
// };

// export default WebSocketComponent;
