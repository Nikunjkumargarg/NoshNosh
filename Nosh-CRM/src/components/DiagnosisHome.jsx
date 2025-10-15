import React, { useEffect, useMemo, useState } from 'react';
import { NOSH_DASHBOARDS_API_KEY, NOSH_DASHBOARDS_BASE_URL } from '../config/apiConfig';
import { useTable } from 'react-table';
import '../styles/Home.css';
import { DIAGNOSIS_TICKETS_COLUMNS } from '../constants/tableConfig';
import SearchBar from './SearchBar';
import { Link } from "react-router-dom";
import Spinner from './Spinner';

const DiagnosisHome = () => {
    const [tickets, setTickets] = useState([]);
    const [showPopup, setShowPopup] = useState(false);
    const [selectedTeam, setSelectedTeam] = useState('');
    const [selectedTicket, setSelectedTicket] = useState('');
    const [errorMessage, setErrorMessage] = useState('');
    const [replacementReason, setReplacementReason] = useState('');

    const fetchUserDetails = async (ticket) => {
        const response = await fetch(`${NOSH_DASHBOARDS_BASE_URL}/users/${ticket.userId}`, {
            method: "GET",
            headers: {
                "x-api-key": NOSH_DASHBOARDS_API_KEY,
            },
        });
        const userData = await response.json();
        return { 
            ...ticket, 
            userData,
            deviceId: userData.NoshID,
            userId: userData.UserID
        };
    };

    const fetchTickets = async () => {
        const response = await fetch(`${NOSH_DASHBOARDS_BASE_URL}/get-tickets?isOpened=${true}&currentStage=diagnosis`);
        const data = await response.json();

        const ticketsWithUserDetails = await Promise.all(data.map(fetchUserDetails));
        setTickets(ticketsWithUserDetails);
    };

    useEffect(() => {
        fetchTickets();
    }, []);

    const handleAssign = () => {
        setShowPopup(true);
    };

    const handleActions = async (row, action) => {
        let ticketData = {};

        if (row.closedOn !== "") {
            window.alert('Ticket already closed');
            return;
        }

        if (action === "assign") {
            setSelectedTicket(row);
            handleAssign();
        } 
        else if (action === "close") {
            const reason = prompt("Please enter the diagnosis before closing the ticket:");
            if (reason) {
                ticketData = {
                    ticketNumber: row.ticketNumber,
                    openedOn: row.openedOn,
                    closedOn: (Math.floor(Date.now() / 1000)).toString(),
                    closedBy: localStorage.getItem('user'),
                    stages: row.stages.map((stage, index) => {
                        if (index === row.stages.length - 1)  {
                            return {
                                ...stage,
                                time: (Math.floor(Date.now() / 1000)).toString(),
                                team: selectedTeam,
                                diagnosisCloseReason: reason
                            };
                        }
                        return stage;
                    })
                };
                console.log(ticketData);
                await submitTicketData(ticketData);
            }
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        if (!selectedTeam) {
            setErrorMessage('Please select a team.');
            return;
        }

        const stageData = {
            time: (Math.floor(Date.now() / 1000)).toString(),
            team: selectedTeam
        };

        if (selectedTeam === 'replacement') {
            stageData.replacementReason = replacementReason;
        }

        const ticketData = {
            ticketNumber: selectedTicket.ticketNumber,
            openedOn: selectedTicket.openedOn,
            currentStage: selectedTeam,
            stages: [
                ...selectedTicket.stages,
                stageData
            ]
        };

        console.log(ticketData);

        await submitTicketData(ticketData);

        setShowPopup(false);
        setSelectedTeam('');
        setSelectedTicket('');
        setReplacementReason('');
    };

    const submitTicketData = async (ticketData) => {
        try {
            const response = await fetch(`${NOSH_DASHBOARDS_BASE_URL}/tickets`, {
                method: 'PATCH',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(ticketData)
            });

            if (!response.ok) {
                throw new Error('Network response was not ok');
            }

            const result = await response.json();
            console.log('Success:', result);
            fetchTickets();

        } catch (error) {
            console.error('Error:', error);
            window.alert("An error occured while submitting")
        }
    };

    const diagnosisTickets = useMemo(() => tickets, [tickets]);
    const diagnosisTicketsColumns = useMemo(() => DIAGNOSIS_TICKETS_COLUMNS, []);
    const diagnosisTicketsTableInstance = useTable({ columns: diagnosisTicketsColumns, data: diagnosisTickets });

    console.log(tickets)
    return (
        <>
            <SearchBar />
            {tickets.length > 0 ?
                <div className="table-container">
                    <h2>Diagnosis Tickets</h2>
                    <table {...diagnosisTicketsTableInstance.getTableProps()} className="table">
                        <thead>
                            {diagnosisTicketsTableInstance.headerGroups.map(headerGroup => (
                                <tr {...headerGroup.getHeaderGroupProps()}>
                                    {headerGroup.headers.map(column => (
                                        <th {...column.getHeaderProps()}>{column.render('Header')}</th>
                                    ))}
                                    <th>Actions</th>
                                </tr>
                            ))}
                        </thead>
                        <tbody {...diagnosisTicketsTableInstance.getTableBodyProps()}>
                            {diagnosisTicketsTableInstance.rows.map(row => {
                                diagnosisTicketsTableInstance.prepareRow(row);
                                return (
                                    <>
                                    <tr {...row.getRowProps()}>
                                        {row.cells.map(cell => {
                                            if (cell.column.Header === 'Name') {
                                                let { userId, deviceId } = row.original;
                                                return (
                                                    <td {...cell.getCellProps()}>
                                                        <Link to={`/devices/${deviceId}/${userId}`}>
                                                            {cell.render('Cell')}
                                                        </Link>
                                                    </td>
                                                );
                                            }
                                            return <td {...cell.getCellProps()}>{cell.render('Cell')}</td>;
                                        })}
                                        <td className='row-actions-diagnosis'>
                                            <div className='row-actions'>
                                                <button className="action-button" onClick={() => handleActions(row.original, 'close')}>Close</button>
                                                <button className="action-button" onClick={() => handleActions(row.original, 'assign')}>Assign</button>
                                            </div>
                                        </td>
                                    </tr>

                                    {/* {row.original.stages.length > 1 && (() => {
                                        const previousStage = row.original.stages[row.original.stages.length - 2];
                                        
                                        return (
                                            <tr className={`additional-info-row ${previousStage.replacementResult}`}>
                                                <td colSpan={diagnosisTicketsColumns.length + 1}>
                                                    <div className="expanded-content">
                                                        <strong>Request {previousStage.replacementResult || 'N/A'} </strong>
                                                        <br />
                                                        <strong>Reason provided while requesting:</strong> {previousStage.replacementReason || 'N/A'}
                                                        {previousStage.replacementResult === 'declined' && (
                                                            <>
                                                                <br />
                                                                <strong>Decline reason:</strong> {previousStage.declineReason}
                                                            </>
                                                        )}
                                                    </div>
                                                </td>
                                            </tr>
                                        );
                                    })()} */}
                                    </>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
                :
                <Spinner />
            }

            {showPopup && (
                <div className="popup-overlay">
                    <div className="popup-form">
                        <button className="close-button" onClick={() => setShowPopup(false)}>×</button>
                        <h2>Assign to</h2>
                        <form onSubmit={handleSubmit}>
                            <div className="form-field">
                                <div className="radio-group">
                                    <label style={{ fontWeight: "bold" }}>Assign to...</label>
                                    <label>
                                        <input
                                            type="radio"
                                            value="service"
                                            checked={selectedTeam === 'service'}
                                            onChange={(e) => setSelectedTeam(e.target.value)}
                                            required
                                        />
                                        Service Team
                                    </label>
                                    <label>
                                        <input
                                            type="radio"
                                            value="replacement"
                                            checked={selectedTeam === 'replacement'}
                                            onChange={(e) => setSelectedTeam(e.target.value)}
                                            required
                                        />
                                        Request for Machine Replacement
                                    </label>
                                </div>
                                
                                {selectedTeam === 'replacement' &&
                                    <>
                                        <br/>
                                        <textarea
                                            placeholder='Provide reason why service is not possible'
                                            onChange={(e) => setReplacementReason(e.target.value)}
                                            required={true}
                                        />
                                    </>
                                }
                            </div>
                            {errorMessage && <div className="error-message">{errorMessage}</div>}
                            <button type="submit" className="submit-button">Submit</button>
                        </form>
                    </div>
                </div>
            )}
        </>
    );
};

export default DiagnosisHome;
