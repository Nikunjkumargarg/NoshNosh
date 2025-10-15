import React, { useEffect, useState } from 'react';
import { NOSH_DASHBOARDS_API_KEY, NOSH_DASHBOARDS_BASE_URL } from '../config/apiConfig';
import { useTable } from 'react-table';
import '../styles/Home.css';
import Spinner from './Spinner';
import { REPLACEMENT_TICKETS_COLUMNS } from '../constants/tableConfig';

const ReplacementRequests = () => {
    const [tickets, setTickets] = useState([]);
    const [errorMessage, setErrorMessage] = useState('');

    const fetchUserDetails = async (ticket) => {
        try {
            const response = await fetch(`${NOSH_DASHBOARDS_BASE_URL}/users/${ticket.userId}`, {
                method: "GET",
                headers: {
                    "x-api-key": NOSH_DASHBOARDS_API_KEY,
                },
            });
            const userData = await response.json();
            return { ...ticket, userData };
        } catch (error) {
            console.error('Error fetching user data:', error);
            return { ...ticket, userData: null };
        }
    };

    const fetchReplacementTickets = async () => {
        try {
            const response = await fetch(`${NOSH_DASHBOARDS_BASE_URL}/get-tickets?isOpened=${true}&currentStage=replacement`);
            const data = await response.json();
            
            const ticketsWithUserDetails = await Promise.all(data.map(ticket => fetchUserDetails(ticket)));
            setTickets(ticketsWithUserDetails);
            
        } catch (error) {
            console.error('Error fetching tickets:', error);
            setErrorMessage('Failed to fetch replacement tickets. Please refresh');
        }
    };

    useEffect(() => {
        fetchReplacementTickets();
    }, []);

    const handleApprove = async (ticket) => {
        if (window.confirm("Are you sure you want to approve this replacement?")) {
            const stages = ticket.stages;
            stages[stages.length - 1].replacementResult = 'approved';

            const ticketData = {
                ticketNumber: ticket.ticketNumber,
                openedOn: ticket.openedOn,
                currentStage: 'service',
                stages: [
                    ...stages,
                    {
                        time: (Math.floor(Date.now() / 1000)).toString(),
                        team: 'service'
                    }
                ]
            };

            try {
                const response = await fetch(`${NOSH_DASHBOARDS_BASE_URL}/tickets`, {
                    method: 'PATCH',
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify(ticketData)
                });

                if (!response.ok) {
                    throw new Error('Failed to approve the ticket');
                }

                const result = await response.json();
                console.log('Success:', result);
                fetchReplacementTickets();
            } catch (error) {
                console.error('Error approving ticket:', error);
                setErrorMessage('Failed to approve the ticket');
            }
        }
    };

    const handleDecline = async (ticket) => {
        const declineReason = window.prompt("Please provide a reason for declining this replacement:");

        if (declineReason) {
            const stages = ticket.stages;
            stages[stages.length - 1].replacementResult = 'declined';
            stages[stages.length - 1].declineReason = declineReason;

            const ticketData = {
                ticketNumber: ticket.ticketNumber,
                openedOn: ticket.openedOn,
                currentStage: 'service',
                stages: [
                    ...stages,
                    {
                        time: (Math.floor(Date.now() / 1000)).toString(),
                        team: 'service'
                    }
                ]
            };

            try {
                const response = await fetch(`${NOSH_DASHBOARDS_BASE_URL}/tickets`, {
                    method: 'PATCH',
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify(ticketData)
                });

                if (!response.ok) {
                    throw new Error('Failed to decline the ticket');
                }

                const result = await response.json();
                console.log('Success:', result);
                fetchReplacementTickets();
            } catch (error) {
                console.error('Error declining ticket:', error);
                setErrorMessage('Failed to decline the ticket');
            }
        }
    };

    const replacementTicketsTableInstance = useTable({ columns: REPLACEMENT_TICKETS_COLUMNS, data: tickets });

    return (
        <div className="table-container">
            <h2>Replacement Tickets</h2>
            {/* {tickets.length > 0 ? ( */}
                <table {...replacementTicketsTableInstance.getTableProps()} className="table">
                    <thead>
                        {replacementTicketsTableInstance.headerGroups.map(headerGroup => (
                            <tr {...headerGroup.getHeaderGroupProps()}>
                                {headerGroup.headers.map(column => (
                                    <th {...column.getHeaderProps()}>{column.render('Header')}</th>
                                ))}
                                <th>Actions</th>
                            </tr>
                        ))}
                    </thead>
                    <tbody {...replacementTicketsTableInstance.getTableBodyProps()}>
                        {replacementTicketsTableInstance.rows.map(row => {
                            replacementTicketsTableInstance.prepareRow(row);
                            return (
                                <tr {...row.getRowProps()}>
                                    {row.cells.map(cell => (
                                        <td {...cell.getCellProps()}>{cell.render('Cell')}</td>
                                    ))}
                                    <td>
                                        <div className='row-actions'>
                                            <button className="action-button" onClick={() => handleApprove(row.original)}>Approve</button>
                                            <button className="action-button decline-button" onClick={() => handleDecline(row.original)}>Decline</button>
                                        </div>
                                    </td>
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
            {/* ) : (
                <Spinner />
            )} */}
            {errorMessage && <div className="error-message">{errorMessage}</div>}
        </div>
    );
};

export default ReplacementRequests;
