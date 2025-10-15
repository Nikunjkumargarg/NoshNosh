import React, { useState } from 'react';
import { NOSH_DASHBOARDS_API_KEY, NOSH_DASHBOARDS_BASE_URL } from '../config/apiConfig';
import '../styles/PopupForm.css';
import { sendMail } from '../services/MailingService';
import { v4 as uuidv4 } from 'uuid';

const AssignTicketPopup = ({ onClose, user }) => {
    const [ticketNumber, setTicketNumber] = useState('');
    const [selectedTeam, setSelectedTeam] = useState('');
    const [errorMessage, setErrorMessage] = useState('');
    const [closeTicket, setCloseTicket] = useState(false);
    const [replacementReason, setReplacementReason] = useState('');
    const [serviceReason, setServiceReason] = useState('');
    const [diagnosisReason, setDiagnosisReason] = useState('');
    const [diagnosisTeams, setDiagnosisTeams] = useState([]);
    const [isNewTicket, setIsNewTicket] = useState(false);

    const handleDiagnosisTeamChange = (value) => {
        setDiagnosisTeams(prevTeams => {
            if (prevTeams.includes(value)) {
                return prevTeams.filter(team => team !== value);
            } else {
                return [...prevTeams, value];
            }
        });
    };

    const handleGenerateNewTicket = () => {
        const newUUID = uuidv4();
        setTicketNumber(newUUID);
        setErrorMessage('');
        setIsNewTicket(true);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setErrorMessage('');

        let ticketData = {};
        let newTicketFlag = true;
        try {
            const response = await fetch(`${NOSH_DASHBOARDS_BASE_URL}/tickets?ticketNumber=${ticketNumber}`);
            const data = await response.json();
            
            if (data.length > 0) {
                const ticket = data[0];
                console.log(ticket)

                if (ticket.closedOn !== "") {
                    setErrorMessage("This ticket is closed and cannot be edited.");
                    return;
                }

                if (ticket.userId !== user) {
                    setErrorMessage("This ticket belongs to another user.");
                    return;
                }

                if(!closeTicket) {   
                    if (ticket.currentStage === selectedTeam) {
                        setErrorMessage("This ticket is already assigned to the selected team.");
                        return;
                    }   
                }

                newTicketFlag = false;
                ticketData = {
                    ticketNumber: ticketNumber,
                    openedOn: ticket.openedOn,
                    closedOn: closeTicket ? (Math.floor(Date.now() / 1000)).toString() : "",
                    currentStage: closeTicket ? ticket.currentStage : selectedTeam,
                    stages: closeTicket ? ticket.stages : [
                        ...ticket.stages,
                        {
                            time: (Math.floor(Date.now() / 1000)).toString(),
                            team: selectedTeam,
                            reason: selectedTeam === 'replacement' ? replacementReason :
                                selectedTeam === 'service' ? serviceReason :
                                selectedTeam === 'diagnosis' ? diagnosisReason : ''
                        }
                    ]
                };
            } else {
                if(closeTicket) {
                    setErrorMessage("This ticket does not exist.");
                    return;
                }

                ticketData = {
                    ticketNumber: ticketNumber,
                    openedBy: localStorage.getItem('user'),
                    openedOn: (Math.floor(Date.now() / 1000)).toString(),
                    closedOn: closeTicket ? (Math.floor(Date.now() / 1000)).toString() : "",
                    currentStage: selectedTeam,
                    userId: user,
                    stages: [
                        {
                            time: (Math.floor(Date.now() / 1000)).toString(),
                            team: selectedTeam,
                            reason: selectedTeam === 'replacement' ? replacementReason :
                                selectedTeam === 'service' ? serviceReason :
                                selectedTeam === 'diagnosis' ? diagnosisReason : '',
                            ...(selectedTeam === 'diagnosis' ? { diagnosisTeams } : {})
                        }
                    ]
                };
            }
        } catch (error) {
            setErrorMessage("Error fetching ticket data.");
            console.error('Error:', error);
            return;
        }

        if (errorMessage) {
            return;
        }

        try {
            const response = await fetch(`${NOSH_DASHBOARDS_BASE_URL}/tickets`, {
                method: newTicketFlag ? 'POST' : 'PATCH',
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

            onClose();
        } catch (error) {
            console.error('Error:', error);
        }

        try {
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
            } else if (selectedTeam === 'service') {
                emailIds = emailMap.service;
            }

            emailIds.forEach(emailId => {
                // console.log(emailId);
                sendMail(emailId, "ticket-assigned", ticketData);
            });
        } catch (error) {
            console.error('Error in mailing:', error);
        }
    };

    return (
        <div className="popup-overlay">
            <div className="popup-form">
                <button className="close-button" onClick={onClose}>×</button>
                <h2>Update ticket or create new</h2>
                <form onSubmit={handleSubmit}>
                    <div className="form-field">
                        <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                            <input
                                type="text"
                                placeholder='Enter ticket number to edit'
                                value={ticketNumber}
                                onChange={(e) => setTicketNumber(e.target.value)}
                                required
                                style={{ flex: 1 }}
                                disabled={isNewTicket}
                            />
                            <button 
                                type="button" 
                                onClick={handleGenerateNewTicket} 
                                className='submit-button'
                                disabled={isNewTicket}
                            >
                                Create New
                            </button>
                        </div>
                    </div>
                    {!closeTicket && (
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
                            {selectedTeam === 'replacement' &&
                                    <>
                                        <br/>
                                        <textarea
                                            placeholder='Provide reason for replacement'
                                            value={replacementReason}
                                            onChange={(e) => setReplacementReason(e.target.value)}
                                            required={true}
                                        />
                                    </>
                                }
                            {selectedTeam === 'service' &&
                                    <>
                                        <br/>
                                        <textarea
                                            placeholder='Provide reason for service'
                                            value={serviceReason}
                                            onChange={(e) => setServiceReason(e.target.value)}
                                            required={true}
                                        />
                                    </>
                                }
                            {selectedTeam === 'diagnosis' &&
                                    <>
                                        <br/>
                                        <textarea
                                            placeholder='Provide reason for diagnosis'
                                            value={diagnosisReason}
                                            onChange={(e) => setDiagnosisReason(e.target.value)}
                                            required={true}
                                        />
                                    </>
                                }
                        </div>
                    )}
                    <div className="form-field">
                        <label>
                            <input
                                type="checkbox"
                                checked={closeTicket}
                                onChange={(e) => setCloseTicket(e.target.checked)}
                            />
                            Close Ticket
                        </label>
                    </div>
                    {errorMessage && <div className="error-message">{errorMessage}</div>}
                    <button type="submit" className="submit-button">Submit</button>
                </form>
            </div>
        </div>
    );
};

export default AssignTicketPopup;
