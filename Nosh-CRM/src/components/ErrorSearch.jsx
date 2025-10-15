import React, { useState, useEffect } from 'react';
import { NOSH_DASHBOARDS_BASE_URL } from '../config/apiConfig';

const ErrorSearch = ({ onErrorSelect }) => {
    const [allErrors, setAllErrors] = useState([]);
    const [searchQuery, setSearchQuery] = useState('');
    const [searchResults, setSearchResults] = useState([]);
    const [selectedError, setSelectedError] = useState(null);

    useEffect(() => {
        fetch(`${NOSH_DASHBOARDS_BASE_URL}/device-errors?status=approved`)
            .then(response => response.json())
            .then(errors => {
                setAllErrors(errors);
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

    const handleErrorClick = (error) => {
        setSelectedError(error);
        setSearchQuery('');
        setSearchResults([]);
    };

    const handleSubmit = () => {
        if (selectedError) {
            onErrorSelect(selectedError);
        }
    };

    return (
        <div>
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
                            onClick={() => handleErrorClick(error)}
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
                    {selectedError ? selectedError.errorCode : ''}
                </div>
                <div className="separator"></div>
                <div className="error-description">
                    <span className='error-label'>Title:</span>
                    <br />
                    {selectedError ? selectedError.title : ''}
                </div>
            </div>

            <div className='error-view-window solution-container'> 
                <span className='error-label'>Solution:</span>
                <textarea 
                    className='solution-textarea'
                    value={selectedError ? selectedError.solution || '' : ''}
                    readOnly 
                    rows={4}
                />
            </div>

            <button 
                className="submit-button"
                onClick={handleSubmit}
                disabled={!selectedError}
            >
                Confirm Error
            </button>
        </div>
    );
};

export default ErrorSearch;