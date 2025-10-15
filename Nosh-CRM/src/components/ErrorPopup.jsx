import React, { useState, useEffect } from 'react';
import { NOSH_DASHBOARDS_API_KEY, NOSH_DASHBOARDS_BASE_URL } from '../config/apiConfig';
import '../styles/PopupForm.css';
import { v4 as uuidv4 } from 'uuid';

const AddErrorPopup = ({ onClose, title, displayFlag, onErrorSelect, cooking }) => {
    const [allErrors, setAllErrors] = useState([]);
    const [errorTitle, setErrorTitle] = useState('');
    const [errorCode, setErrorCode] = useState('');
    const [selectedTeam, setSelectedTeam] = useState('');
    const [searchQuery, setSearchQuery] = useState('');
    const [searchResults, setSearchResults] = useState([]);
    const [solution, setSolution] = useState('');
    const [newErrorTitle, setNewErrorTitle] = useState('');
    const [newErrorDescription, setNewErrorDescription] = useState('');
    const [isAddingNewError, setIsAddingNewError] = useState(false);

    useEffect(() => {
        fetch(`${NOSH_DASHBOARDS_BASE_URL}/device-errors?status=approved`)
            .then(response => response.json())
            .then(errors => {
                setAllErrors(errors);
                console.log("errors", errors);
            });
    }, []);

    const handleSearch = (e) => {
        const query = e.target.value.toLowerCase();
        setSearchQuery(query);
        if (!query) {
            setSearchResults([]);
            return;
        }
        const results = allErrors.filter(error => 
            error.errorCode.toLowerCase().includes(query) || 
            error.title.toLowerCase().includes(query)
        );
        setSearchResults(results);
    };

    const handleConfirmError = (error, flag) => {
        setErrorTitle(error.title);
        setErrorCode(error.errorCode);
        setSolution(error.solution);
        setSearchQuery('');
        setSearchResults([]);
        console.log('Error Code:', error.errorCode);
        if (flag) {
            console.log("cooking", cooking)
            if(window.confirm("Are you sure?", )){
                let errorString = ""
                if(!cooking.cookingError || cooking.cookingError == "")
                    errorString = error.errorCode
                else
                    errorString = cooking.cookingError + "," + error.errorCode

                console.log(errorString)
                const updated_cooking = {
                    ...cooking,
                    cookingError: errorString
                }
                fetch(`${NOSH_DASHBOARDS_BASE_URL}/cooking`, {
                    method: "PATCH",
                    body: JSON.stringify(updated_cooking)
                })
                .then((response) => response.json())
                .then((data) => { 
                    console.log(data); 
                })
            }
            onClose();
        }
    };

    const handleAddNewError = (e) => {
        e.preventDefault();
        const newError = {
            errorID: uuidv4(),
            timestamp: `${Math.floor(Date.now() / 1000)}`,
            title: newErrorTitle,
            description: newErrorDescription,
            team: selectedTeam,
            status: 'pending',
            assosiatedCooking: cooking.cookingId,
            assosiatedUser: cooking.userId
        };
        
        fetch("https://fls8oe8xp7.execute-api.ap-south-1.amazonaws.com/dev/device_errors", 
            {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(newError)
            })
            .then(response => response.json())
            .then(data => console.log(data));
        
        const updated_cooking = {
            ...cooking,
            cookingError: cooking.cookingError 
                ? `${cooking.cookingError},TEMP#${newError.errorID}`
                : `TEMP#${newError.errorID}`
        }

        fetch(`${NOSH_DASHBOARDS_BASE_URL}/cooking`, {
            method: "PATCH",
            body: JSON.stringify(updated_cooking)
        })
        .then((response) => response.json())
        .then((data) => { 
            console.log(data);  
        })

        console.log('New Error:', newError);
        setNewErrorTitle('');
        setNewErrorDescription('');
        setSelectedTeam('');
        onClose();
    };

    return (
        <div className="popup-overlay">
            <div className="popup-form">
                <button className="close-button" onClick={onClose}>×</button>
                <h2>{title !== '' ? title : "Add Error"}</h2>
                <input 
                    type="text" 
                    value={searchQuery} 
                    onChange={handleSearch} 
                    placeholder="Search for Error Code or Title" 
                    className="search-bar"
                />
                {searchResults.length > 0 && (
                    <div className="search-results">
                        {searchResults.map(error => (
                            <div 
                                key={error.errorCode} 
                                className="search-result-item" 
                                onClick={() => handleConfirmError(error, false)}
                            >
                                {error.errorCode} : {error.title}
                            </div>
                        ))}
                    </div>
                )}

                <div className="error-view-window">
                    <div className="error-number">
                        <span className='error-label'>Error Code:</span>
                        <br />
                        {errorCode}
                    </div>
                    <div className="separator"></div>
                    <div className="error-description">
                        <span className='error-label'>Title:</span>
                        <br />
                        {errorTitle}
                    </div>
                </div>

                <div className='error-view-window solution-container'> 
                    <span className='error-label'>Solution:</span>
                    <textarea 
                        className='solution-textarea'
                        value={solution}
                        readOnly 
                        rows={4}
                    />
                </div>

                <button 
                    className="submit-button"
                    onClick={() => handleConfirmError({ errorCode: errorCode, title: errorTitle }, true)}
                >
                    Confirm Error
                </button>

                {displayFlag !== false && (
                    <button 
                        className="submit-button"
                        onClick={() => setIsAddingNewError(true)}
                    >
                        Add New Error
                    </button>
                )}

                {isAddingNewError && (
                    <form onSubmit={handleAddNewError} className="new-error-form">
                        <h2>Add New Error</h2>
                        <div className="form-field">
                            <input
                                type="text"
                                value={newErrorTitle}
                                onChange={(e) => setNewErrorTitle(e.target.value)}
                                placeholder="Enter error title" 
                                required
                            />
                        </div>
                        <div className="form-field">
                            <textarea
                                type="text"
                                value={newErrorDescription}
                                onChange={(e) => setNewErrorDescription(e.target.value)}
                                placeholder="Enter description of error..." 
                                required
                                rows={4}
                            />
                        </div>
                        
                        <div className="form-field">
                            <div className="radio-group">
                                <label style={{fontWeight:"bold"}}>Team</label>
                                <label>
                                    <input
                                        type="radio"
                                        value="software"
                                        checked={selectedTeam === 'software'}
                                        onChange={(e) => setSelectedTeam(e.target.value)}
                                        required
                                    />
                                    Software Issue
                                </label>
                                <label>
                                    <input
                                        type="radio"
                                        value="hardware"
                                        checked={selectedTeam === 'hardware'}
                                        onChange={(e) => setSelectedTeam(e.target.value)}
                                        required
                                    />
                                    Hardware Issue
                                </label>
                                <label>
                                    <input
                                        type="radio"
                                        value="food"
                                        checked={selectedTeam === 'food'}
                                        onChange={(e) => setSelectedTeam(e.target.value)}
                                        required
                                    />
                                    Food Issue
                                </label>
                            </div>
                        </div>
                        <button type="submit" className="submit-button">Submit</button>
                    </form>
                )}
            </div>
        </div>
    );
};

export default AddErrorPopup;
