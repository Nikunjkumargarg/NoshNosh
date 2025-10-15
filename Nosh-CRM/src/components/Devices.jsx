import React, { useState, useEffect, useMemo } from "react";
import { NOSH_DASHBOARDS_API_KEY, NOSH_DASHBOARDS_BASE_URL } from '../config/apiConfig';
import { useParams } from "react-router-dom";
import SearchBar from "./SearchBar";
import "../styles/Devices.css";
import LineChart from './Timeline';
import { DEVICE_COLUMNS , TICKET_COLUMNS , OPEN_TICKET_COLUMNS} from '../constants/tableConfig';
import { useTable } from "react-table";
import DataPopup from './DataPopup';
import AssignTicketPopup from './AssignTicketPopup';
import AddErrorPopup from "./ErrorPopup";
import MessageBox from "./MessageBox";
import Spinner from "./Spinner";
import ServiceCostAnalysis from './ServiceCostAnalysis';

const Devices = ({ cookings }) => {
    const { noshId, userId } = useParams();
    const [selectedUser, setSelectedUser] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [view, setView] = useState('total');
    // const [userCookings, setUserCookings] = useState([]);
    const [filteredCookings, setFilteredCookings] = useState([]);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [dataToRender, setDataToRender] = useState([]);

    const [showTicketPopup, setShowTicketPopup] = useState(false);
    const [showErrorPopup, setShowErrorPopup] = useState(false);
    const [errorCooking, setErrorCooking] = useState(null);
    const [showServiceCostAnalysis, setShowServiceCostAnalysis] = useState(false);

    const [allTickets, setAllTickets] = useState([])
    // const [openTickets, setOpenTickets] = useState([])
    const [ticketsToShow, setTicketsToShow] = useState([])
    const [installationDate, setInstallationDate] = useState('');
    const [purchaseDate, setPurchaseDate] = useState();
    const [warrantyExpirationDate, setWarrantyExpirationDate] = useState();
    const [serviceCostData, setServiceCostData] = useState({
        totalServiceCost: 0.0,
        totalPaidServiceCount: 0,
        avgServiceCost: 0.0
    });

    const handleAssignClick = () => {
        setShowTicketPopup(true);
    };

    const handleCloseAssignPopup = () => {
        setShowTicketPopup(false);
    };

    const handleErrorClick = (cooking) => {
        setErrorCooking(cooking);
        setShowErrorPopup(true);
    };

    const handleCloseErrorPopup = () => {
        setShowErrorPopup(false);
    };

    const handleServiceCostAnalysis = () => {
        setShowServiceCostAnalysis(true);
    };

    const handleCloseServiceCostAnalysis = () => {
        setShowServiceCostAnalysis(false);
    };

    useEffect(() => {
        if (cookings && cookings.length > 0) {
            console.log('Cookings data loaded:', cookings);
        }
    }, [cookings]);

    useEffect(() => {
        if (userId) {
            fetchUserDetails(userId);
        }
    }, [userId]);

    useEffect(() => {
        fetchTickets();
    }, [view, userId]);

    useEffect(() => {
        if (noshId) {
            fecthInstallationAndPurchaseDates();
        }
    }, [noshId]);

    const fetchData = async (url) => {
        try {
            const response = await fetch(url, {
                method: "GET",
                headers: {
                    "x-api-key": NOSH_DASHBOARDS_API_KEY,
                },
            });

            const data = await response.json();
            if (!response.ok) {
                throw new Error(data.message || "An error occurred");
            }
            return data;
        } catch (error) {
            console.error(`Error fetching data from ${url}: ${error.message}`);
            return null;
        }
    };

    const fetchUserDetails = async (userId) => {
        setLoading(true);
        try {
            const userIdHash = userId;
            const userDataUrl = `${NOSH_DASHBOARDS_BASE_URL}/users/${userIdHash}`;
            // const noshApiUrl = `${NOSH_DASHBOARDS_BASE_URL}/nosh/getnosh?userId=${userIdHash}`;
            const userDietUrl = `${NOSH_DASHBOARDS_BASE_URL}/users/${userIdHash}/diet`;

            const data = await fetchData(`${NOSH_DASHBOARDS_BASE_URL}/get-tickets?userId=${userId}`);
            setAllTickets(data);
            console.log("timeline", data)

            const [userData, userDietData] = await Promise.all([
                fetchData(userDataUrl),
                // fetchData(noshApiUrl),
                fetchData(userDietUrl)
            ]);

            if (userData) {
                setSelectedUser({
                    ...userData,
                    // noshData,
                    userDietData,
                });
                setError(null);
            } else {
                throw new error("Invalid user")
            }
        } catch (error) {
            setError("An error occurred while fetching user details.");
            setSelectedUser({});
        } finally {
            setLoading(false);
        }
    };

    const filterCookings = () => {
        // setLoading(true)
        let filtered = [];
        // console.log("cookings", cookings)
        let userCookings = cookings.filter(cooking => cooking.userId === ("USER#" + userId));
        if (view === 'total') {
            filtered = userCookings || [];
        } else if (view === 'error') {
            filtered = (userCookings || []).filter(cooking => cooking.cookingError);
        } else if (view === 'aborted') {
            filtered = (userCookings || []).filter(cooking => cooking.cookingAbort);
        }
        setFilteredCookings(filtered);
        // setLoading(false)
        console.log(view, filtered)
    };

    useEffect(() => {
        filterCookings();
    }, [view, selectedUser, cookings]);

    const fetchTickets = async () => {
        if (view === 'all') {
            const data = await fetchData(`${NOSH_DASHBOARDS_BASE_URL}/get-tickets?userId=${userId}`);
            setTicketsToShow(data);
        } else if (view === 'open') {
            const data = await fetchData(`${NOSH_DASHBOARDS_BASE_URL}/get-tickets?userId=${userId}&isOpened=${true}`);
            setTicketsToShow(data);
        }
    };

    const fecthInstallationAndPurchaseDates = async () => {
        const data = await fetchData(`${NOSH_DASHBOARDS_BASE_URL}/nosh/installation-and-purchase-date?noshId=${noshId}`);
        setInstallationDate(data.installation_date)
        setWarrantyExpirationDate(data.warranty_expiration_date)
        console.log("installation and purchase dates", data)
    };

    const columns = useMemo(() => {
        if (view === 'total' || view === 'error' || view === 'aborted') {
            return DEVICE_COLUMNS;
        }
        if (view === 'all') {
            return TICKET_COLUMNS;
        }
        if (view === 'open') {
            return OPEN_TICKET_COLUMNS;
        }
        return [];
    }, [view]);

    const data = useMemo(() => {
        if (view === 'total' || view === 'error' || view === 'aborted') {
            // filterCookings()
            return filteredCookings;
        }
        if (view === 'all' || view === 'open') {
            return ticketsToShow;
        }
        return [];
    }, [view, cookings, ticketsToShow, filteredCookings]);

    const tableInstance = useTable({ columns, data });

    // const tableInstance = useTable({ columns: view === 'total' || view === 'error' || view === 'aborted' ? DEVICE_COLUMNS : (view==='all' ? TICKET_COLUMNS : OPEN_TICKET_COLUMNS), 
    //                                     data: view === 'total' || view === 'error' || view === 'aborted' ? filteredCookings : ticketsToShow});


    const handleActions = (row, action) => {
        console.log(row)
        let userIdHash = row.userId.split("#")[1];
        let cookingIdHash = "";
        if(row.cookingId.startsWith("COOKING#"))
            cookingIdHash = row.cookingId.replace("COOKING#","");
        else 
            cookingIdHash = row.cookingId;

        if(action === "logs"){
            fetch(`${NOSH_DASHBOARDS_BASE_URL}/presigned-url?bucket=noshlogs&key=${encodeURIComponent(row.deviceId)}/${userIdHash}/${encodeURIComponent(cookingIdHash)}/cookingLogs_${encodeURIComponent(cookingIdHash)}.txt`,
                {
                    method: "GET",
                    headers: {
                        "x-api-key" : NOSH_DASHBOARDS_API_KEY,
                    },
                }
            )
            .then((response) => {
                if (!response.ok) {
                    throw new Error("Network response was not ok");
                }
                return response.json();
            })
            .then((data) => {
                const link = document.createElement("a");
                link.target = "_blank";
                link.href = data;
                link.click();
            });
        } 
        else if(action === "images"){
            fetch(`${NOSH_DASHBOARDS_BASE_URL}/presigned-url?bucket=noshlogs&key=${encodeURIComponent(row.deviceId)}/${userIdHash}/${encodeURIComponent(cookingIdHash)}/zip_${encodeURIComponent(cookingIdHash)}.zip`,
                {
                    method: "GET",
                    headers: {
                        "x-api-key" : NOSH_DASHBOARDS_API_KEY,
                    },
                }
            )
            .then((response) => {
                if (!response.ok) {
                    throw new Error("Network response was not ok");
                }
                return response.json();
            })
            .then((data) => {
                const link = document.createElement("a");
                link.target = "_blank";
                link.href = data;
                link.click();
            });
        } 
        else if(action === "plot"){
            fetch(`${NOSH_DASHBOARDS_BASE_URL}/cooking/logs?deviceId=${encodeURIComponent(row.deviceId)}&userId=${encodeURIComponent(row.userId)}&cookingId=${encodeURIComponent(row.cookingId)}&timestamp=${encodeURIComponent(row.timestamp)}`, 
                {
                    method:'GET',
                    headers: {'x-api-key': 'UCxyRaQ7FV64vu9jE9R7d5hyO3OkGl7vysWM01q3'},
                }
                )
                .then((response) => response.json())
                .then((data) => {   
                    const dataToRender = data[0].slice(1);
                    if(dataToRender)
                        handleOpenModal(dataToRender)
                    else
                        window.alert("No data found")
                    })
                .catch((err) => {
                    console.log(err);
                }
            );
        }
        else if(action === "recipe"){
            fetch(`${NOSH_DASHBOARDS_BASE_URL}/presigned-url?bucket=amplify-noshapp-dev-124225-deployment&key=${row.dish}/${row.recipe}.recipe`, {
                    method:'GET',
                    headers: {'x-api-key': 'UCxyRaQ7FV64vu9jE9R7d5hyO3OkGl7vysWM01q3'},
                })
                .then((response) => response.json())
                .then((url) => {
                    window.open(url, '_blank').focus();
                    })
                .catch((err) => {
                    console.log(err);
                }
            );
        }

    }

    const handleOpenModal = (data) => {
        setDataToRender(data);
        setIsModalOpen(true);
    };

    const handleCloseModal = () => {
        setIsModalOpen(false);
    };

    const fetchErrorDetails = async (errorId) => {
        try {
            const response = await fetch(`https://fls8oe8xp7.execute-api.ap-south-1.amazonaws.com/dev/device_errors?errorID=${errorId}`, {
                headers: {
                    "x-api-key": NOSH_DASHBOARDS_API_KEY,
                },
            });
            const data = await response.json();
            return data.length > 0 ? data[0].title : '';
        } catch (error) {
            console.error('Error fetching error details:', error);
            return '';
        }
    };

    const handleMouseEnter = async (event, errorId) => {
        const title = await fetchErrorDetails(errorId);
        event.target.setAttribute('title', title);
    };

    const calculateTotalServiceCost = () => {
        let totalServiceCost = 0;
        let totalPaidServiceCount = 0;
        allTickets.forEach(ticket => {
            if(ticket?.totalServiceCost > 0) {
                totalServiceCost += ticket?.totalServiceCost;
                totalPaidServiceCount++;
            }
        });     
        setServiceCostData({
            totalServiceCost: totalServiceCost.toFixed(2),
            totalPaidServiceCount,
            avgServiceCost: (totalServiceCost / totalPaidServiceCount).toFixed(2) || 0.00
        });
    }



    useEffect(() => {
        calculateTotalServiceCost();
    }, [allTickets]);

    if (!userId) return <MessageBox type="info" message="No user selected. Continue by searching for one." />;
    if (error) return <MessageBox type="error" message={error} />;
    if (loading) return <MessageBox type="loading" message="Loading..." />;

    return (
        <>
            <SearchBar />
            
            <div>
                <DataPopup
                    isOpen={isModalOpen}
                    onClose={handleCloseModal}
                    lines={dataToRender}
                />
            </div>

            {showTicketPopup && (
                <AssignTicketPopup
                    title="Assign Ticket"
                    onClose={handleCloseAssignPopup}
                    user={userId}
                />
            )}

            {showErrorPopup && (
                <AddErrorPopup
                    title="Add Error"
                    onClose={handleCloseErrorPopup}
                    displayFlag={true}
                    cooking={errorCooking}
                />
            )}

            {showServiceCostAnalysis && (
                <ServiceCostAnalysis
                    tickets={allTickets}
                    onClose={handleCloseServiceCostAnalysis}
                />
            )}

            <div className="content-container">
                <div className="first-container">
                    <div className="user-info">
                        {selectedUser ? (
                            <>
                                <div className="user-info-row">
                                    <p>Username: {selectedUser.Username}</p>
                                    <p>Login ID: {selectedUser.LoginID}</p>
                                    
                                </div>
                                <div className="user-info-row">
                                    <p>Nosh ID: {noshId != "null" ? noshId : "No Nosh linked"}</p>
                                    <p>Warranty Expires On: {warrantyExpirationDate != "-1" ? new Date(warrantyExpirationDate * 1000).toLocaleDateString('en-GB') : "No Warranty linked"}</p>
                                </div>
                            </>
                        ) : (
                            <div className="user-info-row">
                                <p>None</p>
                            </div>
                        )}
                    </div>

                    <div className="user-info">
                        {selectedUser && selectedUser.userDietData ? (
                            <>
                                <div className="user-info-row">
                                    <p>Spice: {selectedUser.userDietData.Levels.Spice}</p>
                                    <p>Salt: {selectedUser.userDietData.Levels.Salt}</p>
                                </div>
                                <div className="user-info-row">
                                    <p>Oil: {selectedUser.userDietData.Levels.Oil}</p>
                                    <p>Allergens: {selectedUser.userDietData.Allergens.length > 0 ? selectedUser.userDietData.Allergens.join(', ') : "None"}</p>
                                </div>
                            </>
                        ) : (
                            <div className="user-info-row">
                                <p>None</p>
                            </div>
                        )}
                    </div>

                    <div className="user-info">
                        {selectedUser ? (
                            <>
                                <div className="user-info-row">
                                    <p>Total service cost: Rs. {serviceCostData.totalServiceCost}</p>
                                </div>
                                <div className="user-info-row">
                                    <p>Paid service count: {serviceCostData.totalPaidServiceCount}</p>
                                </div>
                                <div className="user-info-row">
                                    <p>Avg cost: Rs. {serviceCostData.avgServiceCost}</p>
                                    <button 
                                        className="submit-button" 
                                        style={{marginBottom: "10px"}}
                                        onClick={handleServiceCostAnalysis}
                                    >
                                        Analyse Monthly Cost
                                    </button>
                                </div>
                            </>
                        ) : (
                                <div className="user-info-row">
                                    <p>None</p>
                                </div>
                            )}
                    </div>


                    <div >
                        {selectedUser ? (
                            <>
                                <button className="first-container-button">Run Auto-diagnosis</button>
                                <br/>
                                {(localStorage.getItem('loginType') === "support" || localStorage.getItem('loginType') === "admin") &&
                                    <button className="first-container-button" onClick={handleAssignClick}>Ticketing</button>
                                }
                            </>
                        ) : (
                            "None"
                        )}
                    </div>
                </div>

                <LineChart tickets={allTickets} installationDate={installationDate} purchaseDate={'1718059993'}/>   
                
                <div className="table-container">
                    <div className="view-switch">
                        <button 
                            className={`view-changing-button ${view === 'total' ? 'active' : ''}`} 
                            onClick={() => setView('total')}
                        >
                            Total Cooking
                        </button>
                        <button 
                            className={`view-changing-button ${view === 'error' ? 'active' : ''}`} 
                            onClick={() => setView('error')}
                        >
                            Error Cooking
                        </button>
                        <button 
                            className={`view-changing-button ${view === 'aborted' ? 'active' : ''}`} 
                            onClick={() => setView('aborted')}
                        >
                            Aborted Cooking
                        </button>
                        <button 
                            className={`view-changing-button ${view === 'all' ? 'active' : ''}`} 
                            onClick={() => setView('all')}
                        >
                            All tickets
                        </button>
                        <button 
                            className={`view-changing-button ${view === 'open' ? 'active' : ''}`} 
                            onClick={() => setView('open')}
                        >
                            Open tickets
                        </button>
                    </div>


                    
                    {view === 'total' || view === 'error' || view === 'aborted' ? (
                        filteredCookings.length === 0 ? (
                            <div>No cookings found for the selected filter.</div>
                        ) : 
                        (
                            // filteredCookings.length === 0 ? (
                            //    
                            // ) : 
                            (
                                <>
                                    <table {...tableInstance.getTableProps()} className="table">
                                        <thead>
                                            {tableInstance.headerGroups.map(headerGroup => (
                                                <tr {...headerGroup.getHeaderGroupProps()}>
                                                    {headerGroup.headers.map(column => (
                                                        <th {...column.getHeaderProps()}>{column.render('Header')}</th>
                                                    ))}
                                                    <th>Actions</th>
                                                </tr>
                                            ))}
                                        </thead>
                                        <tbody {...tableInstance.getTableBodyProps()}>
                                            {tableInstance.rows.map(row => {
                                                tableInstance.prepareRow(row);
                                                return (
                                                    <tr {...row.getRowProps()}>
                                                        {row.cells.map(cell => {
                                                            if (cell.column.id === 'cookingError') {
                                                                const errors = cell.value ? cell.value.split(',') : [];
                                                                return (
                                                                    <td {...cell.getCellProps()}>
                                                                        {errors && errors.map((error, index) => {
                                                                            if (error.startsWith('TEMP#')) {
                                                                                const errorId = error.split('#')[1];
                                                                                return (
                                                                                    <span 
                                                                                        key={index}
                                                                                        className="error-icon"
                                                                                        onMouseEnter={(e) => handleMouseEnter(e, errorId)}
                                                                                    >
                                                                                        ⚠️{index < errors.length - 1 ? ', ' : ''}
                                                                                    </span>
                                                                                );
                                                                            } else {
                                                                                return (
                                                                                    <span key={index}>
                                                                                        {error}{index < errors.length - 1 ? ', ' : ''}
                                                                                    </span>
                                                                                );
                                                                            }
                                                                        })}
                                                                    </td>
                                                                );
                                                            }
                                                            return <td {...cell.getCellProps()}>{cell.render('Cell')}</td>;
                                                        })}
                                                        <td className='row-actions1'>
                                                            <div className='row-actions'>
                                                                <button className="action-button" onClick={() => handleActions(row.original, 'logs')}>Logs</button>
                                                                <button className="action-button" onClick={() => handleActions(row.original, 'images')}>Images</button>
                                                                <button className="action-button" onClick={() => handleActions(row.original, 'plot')}>Plot</button>
                                                                <button className="action-button" onClick={() => handleActions(row.original, 'recipe')}>Recipe</button>
                                                                <button className="action-button" onClick={() => handleErrorClick(row.original)}>Error</button>
                                                            </div>
                                                        </td>
                                                    </tr>
                                                );
                                            })}
                                        </tbody>
                                    </table>
                                </>
                            )
                        )
                    ) : (
                        <>
                            <table {...tableInstance.getTableProps()} className="table">
                                <thead>
                                    {tableInstance.headerGroups.map(headerGroup => (
                                        <tr {...headerGroup.getHeaderGroupProps()}>
                                            {headerGroup.headers.map(column => (
                                                <th {...column.getHeaderProps()}>{column.render('Header')}</th>
                                            ))}
                                        </tr>
                                    ))}
                                </thead>
                                <tbody {...tableInstance.getTableBodyProps()}>
                                    {tableInstance.rows.map(row => {
                                        tableInstance.prepareRow(row);
                                        return (
                                            <tr {...row.getRowProps()}>
                                                {row.cells.map(cell => {
                                                    return <td {...cell.getCellProps()}>{cell.render('Cell')}</td>;
                                                })}
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </>
                    )}

                </div>
            </div>
        </>
    );
};

export default Devices;
