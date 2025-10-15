import React, { useMemo , useState, useEffect, useRef } from 'react';
import { useTable, useSortBy, usePagination, useGlobalFilter, useFilters, useAsyncDebounce } from 'react-table';
import { NOSH_DASHBOARDS_API_KEY, NOSH_DASHBOARDS_BASE_URL } from '../config/apiConfig';
import { COLUMNS } from '../constants/tableConfig';
// import { cookingsCSVData } from '../constants/csvDataStructure';
import '../styles/Cookings.css';
import Sidebar from "./Sidebar"
import Spinner from "./Spinner"
import Navbar from './Navbar';
import { errorDocumentation } from '../constants/errorDocumentation';
import { CSVLink} from 'react-csv';
import DataPopup from './DataPopup';

const CookingsPage = ({cookings}) => {
    // const [cookings, setCookings] = useState([]);
    const [feedbacks, setFeedbacks] = useState([]);
    const [selectedUser, setSelectedUser] = useState(null);
    const [error, setError] = useState(null);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [dataToRender, setDataToRender] = useState([]);
    const [searchInput, setSearchInput] = useState('');
    // const [debouncedInput, setDebouncedInput] = useState('');
    const [filters, setFilters] = useState([]);

    useEffect(() => {
        fetchData();
    }, []);

    const fetchData = async () => {
        // await fetchCookings();
        await fetchFeedbacks();
    };

    const handleRefreshButton = () => {
        // setCookings([])
        setFeedbacks([])
        fetchData();
    }

    const handleOpenModal = (data) => {
        setDataToRender(data);
        setIsModalOpen(true);
    };

    const handleCloseModal = () => {
        setIsModalOpen(false);
    };


    // useEffect(() => {
    //     const handleClickOutside = (event) => {
    //         if (sidebarRef.current && !sidebarRef.current.contains(event.target)) {
    //             setSelectedUser(null);
    //             setError(null);
    //         }
    //     };

    //     if (selectedUser) {
    //         document.addEventListener('mousedown', handleClickOutside);
    //     } else {
    //         document.removeEventListener('mousedown', handleClickOutside);
    //     }

    //     return () => {
    //         document.removeEventListener('mousedown', handleClickOutside);
    //     };
    // }, [selectedUser]);

    const fetchFeedbacks = async () => {
        const apiUrl = `${NOSH_DASHBOARDS_BASE_URL}/all-feedbacks-prod`;
        try {
            const response = await fetch(apiUrl, {
                method: 'GET',
                headers: {
                    'x-api-key': NOSH_DASHBOARDS_API_KEY,
                },
            });
            const data = await response.json();
            data.sort((a, b) => b.timestamp - a.timestamp);
            setFeedbacks(data);
            // console.log('Feedbacks:', data);
        } catch (error) {
            console.error('Error fetching feedbacks:', error);
        }
    };

    const fetchUserDetails = async (userId) => {
        try {
            console.log(userId);
            const userId_hash = userId.split("#")[1];
            async function fetchData(url) {
                const response = await fetch(url, {
                    method: "GET",
                    headers: {
                        "x-api-key": NOSH_DASHBOARDS_API_KEY,
                    },
                });
            
                const data = await response.json();
            
                if (!response.ok) {
                    const errorMessage = data.message || "An error occurred";
                    console.error(`Error fetching data from ${url}: ${errorMessage}`);
                    return null;
                }
            
                return data;
            }


            const userDataUrl = `${NOSH_DASHBOARDS_BASE_URL}/users/${userId_hash}`;
            const userData = await fetchData(userDataUrl);

            const noshApiUrl = `${NOSH_DASHBOARDS_BASE_URL}/nosh/getnosh?userId=${userId_hash}`;
            const noshData = await fetchData(noshApiUrl);

            const userDietUrl = `${NOSH_DASHBOARDS_BASE_URL}/users/${userId_hash}/diet`;
            const userDietData = await fetchData(userDietUrl);
            // console.log(userDietData)


            const userCookings = cookings.filter((cooking) => cooking.userId === userId);
            const userFeedback = feedbacks.filter((feedback) => feedback.userId === userId_hash);
            // console.log("User Cookings:", userCookings);
            // console.log("User Feed:", userFeedback);            


            //Error
            const errorDict = {}
            const cookingsWithErrors = userCookings.filter(cooking => cooking.cookingError)  
            cookingsWithErrors.forEach(cooking => {
                cooking.cookingError.split(':').forEach(errorCode => {
                    if (errorCode !== "null") {
                        errorDict[errorCode] = (errorDict[errorCode] ?? 0) + 1;
                    }
                })
            });
            const errorCount = Object.keys(errorDict).length;
            const sortedErrors = Object.entries(errorDict)
                .sort(([, countA], [, countB]) => countB - countA)
                .slice(0, 3)
                .map(([name, count]) => ({ name, count})); 


            // Cookings
            const completedCount = userCookings.filter(cooking => cooking.isCompleted).length;
            const totalCookings = userCookings.length;
            const manualCooking  = userCookings.filter((cooking) => cooking.dish === "120-VT-INDN-APTR").length


            // Feedback
            const totalFeedback = userFeedback.length;
            const sumCookingExperience = userFeedback.reduce((sum, feedback) => sum + (feedback.cookingExperience || 0), 0);
            const sumOverallTaste = userFeedback.reduce((sum, feedback) => sum + (feedback.overallTaste || 0), 0);
            const avgCookingExperience = totalFeedback > 0 ? (sumCookingExperience / totalFeedback).toFixed(2) : 0;
            const avgOverallTaste = totalFeedback > 0 ? (sumOverallTaste / totalFeedback).toFixed(2) : 0;
            

            //Dishes
            const dishCountMap = userCookings.reduce((acc, cooking) => {
                if (cooking.dish !== "120-VT-INDN-APTR" && cooking.dishname !== "Not Found") {
                    const dishName = cooking.dishname;
                    if (dishName in acc) {
                        acc[dishName]++;
                    } else {
                        acc[dishName] = 1;
                    }
                }
                return acc;
            }, {});

            const sortedDishes = Object.entries(dishCountMap)
                .sort(([, countA], [, countB]) => countB - countA)
                .slice(0, 3)
                .map(([dishName, count]) => ({ dishName: dishName, numOfCookings: count })); 


            setSelectedUser({
                ...userData,
                noshData,
                userDietData,
                errorCount,
                sortedErrors,
                completedCount,
                totalCookings,
                manualCooking,
                totalFeedback,
                avgCookingExperience,
                avgOverallTaste,
                topDishes: sortedDishes,
            });

            setError(null);
        } 
        catch (error) {
            console.error("Error fetching user details:", error);
            setSelectedUser({});
            setError("An error occurred while fetching user details.");
        }
    };
    

    const columns = useMemo(() => COLUMNS, []);
    const data = useMemo(() => cookings, [cookings]);

    // console.log(data)
    const {
        getTableProps, 
        getTableBodyProps,
        headerGroups,
        prepareRow,
        page,
        nextPage,
        previousPage,
        canPreviousPage,
        canNextPage,
        pageOptions,
        gotoPage,
        pageCount,
        setPageSize,
        setFilter,
        setAllFilters,
        state: tableState,
        setGlobalFilter,
    } = useTable({
        columns,
        data,
        initialState: {
            pageIndex: 0,
            pageSize: 25,
            globalFilter: searchInput,
            filters,
        },      
        manualGlobalFilter: false,
    }, useFilters, useGlobalFilter , useSortBy, usePagination);

    const onSearchChange = useAsyncDebounce((value) => {
      setGlobalFilter(value || undefined);
    }, 300);
      

    // useEffect(() => {
    //     const handler = setTimeout(() => {
    //         setDebouncedInput(searchInput);
    //     }, 300); // 300ms delay
    
    //     return () => clearTimeout(handler); // Cleanup
    // }, [searchInput]);
    
    // useEffect(() => {
    //     setGlobalFilter(debouncedInput);
    // }, [debouncedInput, setGlobalFilter]);
    
    const handleSearch = (e) => {
      const value = e.target.value;
      setSearchInput(value);
      onSearchChange(value);
    };
      

    useEffect(() => {
        setFilters(tableState.filters);
    }, [tableState.filters]);

    const handleActions = (row, action) => {
        console.log("row", row)

        let userIdHash = row.userId.split("#")[1];
            let cookingIdHash = "";
            if(row.cookingId.startsWith("COOKING#"))
                cookingIdHash = row.cookingId.replace("COOKING#","");
            else 
                cookingIdHash = row.cookingId;
            console.log(cookingIdHash);

        if(action === "logs"){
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
            fetch(
                `${NOSH_DASHBOARDS_BASE_URL}/cooking/logs?deviceId=${encodeURIComponent(row.deviceId)}&userId=${encodeURIComponent(row.userId)}&cookingId=${encodeURIComponent( row.cookingId)}&timestamp=${encodeURIComponent(row.timestamp)}`, 
                {
                    method:'GET',
                    headers: {'x-api-key': 'UCxyRaQ7FV64vu9jE9R7d5hyO3OkGl7vysWM01q3'},
                }
                )
                .then((response) => response.json())
                .then((data) => {   
                    const dataToRender = data[0].slice(1);
                    // console.log(dataToRender);
                    if(dataToRender)
                        handleOpenModal(dataToRender)
                    else
                        window.alert("No data found")
                    })
                .catch((err) => {
                    console.log(err);
                });
            }
        }


    return (
        <>
            <div>
                <DataPopup
                    isOpen={isModalOpen}
                    onClose={handleCloseModal}
                    lines={dataToRender}
                />
            </div>
            {/* <div className="background-image"></div> */}
            <div className="table-container">    
                <div className="controls-container">
                    <div className="search-container">
                        <input
                            type="text"
                            value={searchInput}
                            onChange={handleSearch}
                            placeholder="Search anything..."
                            className="search-input"
                        />

                        {/* <button onClick={handleRefreshButton} className="table-button" disabled={cookings.length === 0}>
                            Refresh
                        </button> */}

                        <button 
                            className="table-button"
                            disabled={cookings.length === 0}>
                            {cookings.length === 0 ? (
                                'Download' // Display text instead of link when disabled
                            ) : (
                                <CSVLink data={cookings} filename="cookings.csv" className="csv-link">
                                    Download
                                </CSVLink>
                            )}
                        </button>
                    </div>

                    <div className="pagination">
                        <button
                            className="pagination-button"
                            onClick={() => gotoPage(0)}
                            disabled={!canPreviousPage}
                        >
                            {'<<'}
                        </button>
                        <button
                            className="pagination-button"
                            onClick={() => previousPage()}
                            disabled={!canPreviousPage}
                        >
                            {'<'}
                        </button>
                        <span className="pagination-info">
                            Page{' '}
                            <strong>
                                {tableState.pageIndex + 1} of {pageCount}
                            </strong>{' '}
                        </span>
                        <button
                            className="pagination-button"
                            onClick={() => nextPage()}
                            disabled={!canNextPage}
                        >
                            {'>'}
                        </button>
                        <button
                            className="pagination-button"
                            onClick={() => gotoPage(pageCount - 1)}
                            disabled={!canNextPage}
                        >
                            {'>>'}
                        </button>
                        <select
                            className="custom-select"
                            value={tableState.pageSize}
                            onChange={e => setPageSize(Number(e.target.value))}
                        >
                            {[10, 25, 50, 75, 100].map(pageSize => (
                                <option key={pageSize} value={pageSize}>
                                    Show {pageSize}
                                </option>
                            ))}
                        </select>
                    </div>
                </div>

                {data.length == 0 ? (
                    <Spinner />
                ) : ( 
                <>
                <table {...getTableProps()}>
                    <thead>
                        {headerGroups.map((headerGroup) => (
                            <tr {...headerGroup.getHeaderGroupProps()}>
                                {headerGroup.headers.map((column) => (
                                    <th {...column.getHeaderProps(column.getSortByToggleProps())}>
                                        {column.render("Header")}
                                        {column.isSorted ? column.isSortedDesc ? " ▲": " ▼": " ⇅"}
                                        {column.canFilter ? column.render("Filter") : null}
                                    </th>
                                ))}
                                <th>Actions</th>
                            </tr>
                        ))}
                    </thead>
                    <tbody {...getTableBodyProps()}>
                        {page.map((row) => {
                            prepareRow(row);
                            return (
                                <tr {...row.getRowProps()}>
                                    {row.cells.map((cell) => {
                                        if (cell.column.id === 'username') {
                                            return (
                                                <td
                                                    {...row.getRowProps()}
                                                    
                                                    onClick={() => fetchUserDetails(row.original.userId)}
                                                    style={{ cursor: 'pointer', color: 'blue' }}
                                                >
                                                {cell.render("Cell")}
                                                </td>
                                            );
                                        }
                                        if (cell.column.id === 'cookingError') {
                                            return (
                                                <td {...cell.getCellProps()}>
                                                    {cell.value && cell.value.split(':').map((errorCode, index) => (
                                                        <span key={index}>
                                                            <a href={errorDocumentation[errorCode]} target="_blank" rel="noopener noreferrer">{errorCode}</a>
                                                            {index < cell.value.split(':').length - 1 && ', '}
                                                        </span>
                                                    ))}
                                                </td>
                                            );
                                        }
                                    return (
                                        <td {...cell.getCellProps()}>
                                            {cell.render("Cell")}
                                        </td>
                                    )})}
                                    <td>
                                        <div className='row-actions'>
                                            <button className="action-button" onClick={() => handleActions(row.original, 'logs')}>Logs</button>
                                            <button className="action-button" onClick={() => handleActions(row.original, 'plot')}>Plot</button>
                                            {/* <button className="action-button" onClick={() => handleActions(row.original, 'results')}>Results</button> */}
                                        </div>
                                    </td>
                                </tr>
                            );
                        })}
                    </tbody>
                </table>

                <div className={`sidebar-container ${selectedUser ? 'sidebar-open' : ''}`}>
                    {selectedUser && (
                        <Sidebar
                            user={selectedUser}
                            onClose={() => {
                                setSelectedUser(null);
                                setError(null);
                            }}
                            error={error}
                        />
                    )}
                </div>
                </>
            )}
        </div>
    </>
    )
};
export default CookingsPage;
