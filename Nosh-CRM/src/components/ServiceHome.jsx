import React, { useEffect, useMemo, useState } from 'react';
import { NOSH_DASHBOARDS_API_KEY, NOSH_DASHBOARDS_BASE_URL } from '../config/apiConfig';
import { useTable } from 'react-table';
import '../styles/Home.css';
import { SERVICE_TICKETS_COLUMNS } from '../constants/tableConfig';
import SearchBar from './SearchBar';
import { Link } from "react-router-dom";
import Spinner from './Spinner';
import { sendMail } from '../services/MailingService';

const ServiceHome = () => {
    const [tickets, setTickets] = useState([]);
    const [showPopup, setShowPopup] = useState(false);
    const [selectedTeam, setSelectedTeam] = useState('');
    const [diagnosisTeams, setDiagnosisTeams] = useState([]);
    const [selectedTicket, setSelectedTicket] = useState('');
    const [errorMessage, setErrorMessage] = useState('');
    const [replacementReason, setReplacementReason] = useState('');
    const [diagnosisReason, setDiagnosisReason] = useState('');

    const fetchUserDetails = async (ticket) => {
        const response = await fetch(`${NOSH_DASHBOARDS_BASE_URL}/users/${ticket.userId}`, {
            method: "GET",
            headers: {
                "x-api-key": NOSH_DASHBOARDS_API_KEY,
            },
        });
        const userData = await response.json();
        return { ...ticket, userData };
    };

    const fetchTickets = async () => {
        const response = await fetch(`${NOSH_DASHBOARDS_BASE_URL}/get-tickets?isOpened=${true}&currentStage=service`);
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
            const reason = prompt("Please enter the service result before closing the ticket:");
            if (reason) {
                ticketData = {
                    ticketNumber: row.ticketNumber,
                    openedOn: row.openedOn,
                    closedOn: (Math.floor(Date.now() / 1000)).toString(),
                    stages: row.stages.map((stage, index) => {
                        if (index === row.stages.length - 1)  {
                            return {
                                ...stage,
                                time: (Math.floor(Date.now() / 1000)).toString(),
                                serviceCloseReason: reason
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

    const handleDiagnosisTeamChange = (value) => {
        setDiagnosisTeams(prevTeams => {
            if (prevTeams.includes(value)) {
                return prevTeams.filter(team => team !== value);
            } else {
                return [...prevTeams, value];
            }
        });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        if (!selectedTeam) {
            setErrorMessage('Please select a team.');
            return;
        }

        if (selectedTeam === 'diagnosis' && diagnosisTeams.length === 0) {
            setErrorMessage('Please select at least one diagnosis team.');
            return;
        }

        const stageData = {
            time: (Math.floor(Date.now() / 1000)).toString(),
            team: selectedTeam
        };

        if (selectedTeam === 'replacement') {
            stageData.replacementReason = replacementReason;
        } else if (selectedTeam === 'diagnosis') {
            stageData.diagnosisTeams = diagnosisTeams;
            stageData.diagnosisReason = diagnosisReason;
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

        try {
            await submitTicketData(ticketData);

            const response = await fetch("https://jg8v2ijd86.execute-api.ap-south-1.amazonaws.com/dev/crm-mail-ids");
            const emailMap = await response.json();
            let emailIds = [];

            if (selectedTeam === 'diagnosis') {
                if (diagnosisTeams.includes('firmware')) {
                    emailIds = emailIds.concat(emailMap.diagnosis.firmware);
                }
                if (diagnosisTeams.includes('software')) {
                    emailIds = emailIds.concat(emailMap.diagnosis.software);
                }
                if (diagnosisTeams.includes('mechanical')) {
                    emailIds = emailIds.concat(emailMap.diagnosis.mechanical);
                }
            } else if (selectedTeam === 'replacement') {
                emailIds = emailMap.replacement;
            }

            emailIds.forEach(emailId => {
                console.log("sending email to ", emailId);
                sendMail(emailId, "ticket-assigned", ticketData);
            });

            setShowPopup(false);
            setSelectedTeam('');
            setSelectedTicket('');
            setReplacementReason('');
            setDiagnosisTeams([]);
            setDiagnosisReason('');
        } catch (error) {
            console.error('Error submitting ticket or sending emails:', error);
            setErrorMessage('An error occurred while processing your request.');
        }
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

    const serviceTickets = useMemo(() => tickets, [tickets]);
    const serviceTicketsColumns = useMemo(() => SERVICE_TICKETS_COLUMNS, []);
    const serviceTicketsTableInstance = useTable({ columns: serviceTicketsColumns, data: serviceTickets });

    console.log(tickets)
    return (
        <>
            <SearchBar />
            {tickets.length > 0 ?
                <div className="table-container">
                    <h2>Service Tickets</h2>
                    <table {...serviceTicketsTableInstance.getTableProps()} className="table">
                        <thead>
                            {serviceTicketsTableInstance.headerGroups.map(headerGroup => (
                                <tr {...headerGroup.getHeaderGroupProps()}>
                                    {headerGroup.headers.map(column => (
                                        <th {...column.getHeaderProps()}>{column.render('Header')}</th>
                                    ))}
                                    <th>Actions</th>
                                </tr>
                            ))}
                        </thead>
                        <tbody {...serviceTicketsTableInstance.getTableBodyProps()}>
                            {serviceTicketsTableInstance.rows.map(row => {
                                serviceTicketsTableInstance.prepareRow(row);
                                return (
                                    <>
                                    <tr {...row.getRowProps()}>
                                        {row.cells.map(cell => {
                                            if (cell.column.id === 'Name') {
                                                let { userId, deviceId } = row.original;
                                                userId = userId.split('#')[1];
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
                                        <td className='row-actions-service'>
                                            <div className='row-actions'>
                                                <button className="action-button" onClick={() => handleActions(row.original, 'close')}>Close</button>
                                                <button className="action-button" onClick={() => handleActions(row.original, 'assign')}>Assign</button>
                                            </div>
                                        </td>
                                    </tr>

                                    {row.original.stages.length > 1 && (() => {
                                        const previousStage = row.original.stages[row.original.stages.length - 2];
                                        
                                        return (
                                            <tr className={`additional-info-row ${previousStage.replacementResult}`}>
                                                <td colSpan={serviceTicketsColumns.length + 1}>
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
                                    })()}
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
                                            value="diagnosis"
                                            checked={selectedTeam === 'diagnosis'}
                                            onChange={(e) => setSelectedTeam(e.target.value)}
                                            required
                                        />
                                        Diagnosis Team
                                    </label>
                                    {selectedTeam === 'diagnosis' &&
                                        <div className="shift-right">
                                            <label>
                                                <input 
                                                    type="checkbox"
                                                    value="firmware"
                                                    checked={diagnosisTeams.includes('firmware')}
                                                    onChange={(e) => handleDiagnosisTeamChange(e.target.value)}
                                                />
                                                Firmware
                                            </label>
                                            <label>
                                                <input 
                                                    type="checkbox"
                                                    value="software"
                                                    checked={diagnosisTeams.includes('software')}
                                                    onChange={(e) => handleDiagnosisTeamChange(e.target.value)}
                                                />
                                                Software
                                            </label>
                                            <label>
                                                <input 
                                                    type="checkbox"
                                                    value="mechanical"
                                                    checked={diagnosisTeams.includes('mechanical')}
                                                    onChange={(e) => handleDiagnosisTeamChange(e.target.value)}
                                                />
                                                Hardware
                                            </label>
                                        </div>
                                    }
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
                                
                                {selectedTeam === 'replacement' && (
                                    <>
                                        <br/>
                                        <textarea
                                            placeholder='Provide reason for replacement'
                                            onChange={(e) => setReplacementReason(e.target.value)}
                                            required={true}
                                        />
                                    </>
                                )}

                                {selectedTeam === 'diagnosis' && (
                                    <>
                                        <br/>
                                        <textarea
                                            placeholder='Provide reason for diagnosis'
                                            onChange={(e) => setDiagnosisReason(e.target.value)}
                                            required={true}
                                        />
                                    </>
                                )}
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

export default ServiceHome;
