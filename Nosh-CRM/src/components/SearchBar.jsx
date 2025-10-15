import React, {useEffect, useState} from 'react'
import { NOSH_DASHBOARDS_API_KEY, NOSH_DASHBOARDS_BASE_URL } from '../config/apiConfig';
import { Link } from 'react-router-dom';
import "../styles/SearchBar.css"

const SearchBar = () => {
    const [searchResults, setSearchResults] = useState([]);
    const [searchTerm, setSearchTerm] = useState('');
    const [searchData, setSearchData] = useState([])

    useEffect(() => {
        fetchSearchData();
    }, []);

    const fetchSearchData = () => {
        fetch(`${NOSH_DASHBOARDS_BASE_URL}/user-nosh-search`)
        .then(response => response.json())
        .then(searchData => {
            // console.log(searchData)
            setSearchData(searchData)}
        )
    } 

    const handleSearch = async (value) => {
        setSearchTerm(value);
        if (value.trim() === '') {
            setSearchResults([]);
            return;
        }
        try {
            const data = searchData
            let results = data.filter((item) => {
                return (
                  (item.username && item.username.toLowerCase().includes(value.toLowerCase())) ||
                  (item.phone && item.phone.toLowerCase().includes(value.toLowerCase())) ||
                  (item.noshId && item.noshId.toLowerCase().includes(value.toLowerCase()))
                );
              });
            setSearchResults(results);
        } catch (error) {
            console.error('Error fetching search results:', error);
        }
    };

    const handleclear = () => {
        setSearchTerm('');
        setSearchResults([]);
    }

    return (
        <div className='search-div'>
            <div className="input-wrapper">
                <input
                    type="text"
                    className="search-input"
                    value={searchTerm}
                    onChange={(e) => handleSearch(e.target.value)}
                    placeholder="🔎 Search Name, Phone or Device ID"                    
                />
                <button 
                    onClick={handleclear} 
                    className='clear-button'>
                        Clear
                </button>
            </div>

            {searchResults.length > 0 && (
                <div className="search-results-dropdown">
                    {searchResults.map((result, index) => (
                        <div key={index} className="search-result-item" onClick={handleclear}>
                            <Link to={`/devices/${result.noshId}/${result.userId}`}>
                                {result.username} &nbsp; &nbsp; { result.noshId ? `(${result.noshId})` : '(No Nosh Linked)'}
                                <br/>
                                <i style={{fontSize:'15px'}}> 
                                    Phone: <span style={{fontWeight:'bold'}}>
                                                {result.phone}
                                            </span>
                                </i>
                            </Link>
                        </div>
                    ))}
                </div>
            )}
        </div>
    )
}

export default SearchBar;