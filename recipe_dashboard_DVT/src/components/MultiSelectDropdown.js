import React, { useState, useRef, useEffect } from 'react';
import '../styles/MultiSelectDropdown.css';
const MultiSelectDropdown = ({ 
    options,
    selectedValues,
    onChange,
    idField = 'CategoryId',    
    nameField = 'CategoryName' 
}) => {
    const [isOpen, setIsOpen] = useState(false);
    
    return (
        <div className="multi-select-container">
            <div className="selected-categories">
                {selectedValues.map(value => {
                    const option = options.find(opt => opt[idField] === value);
                    return (
                        <span key={value} className="selected-category-tag">
                            {option?.[nameField]}
                            <button 
                                onClick={() => onChange(selectedValues.filter(id => id !== value))}
                                className="remove-tag"
                            >
                                ×
                            </button>
                        </span>
                    );
                })}
            </div>

            <div 
                className="dropdown-header" 
                onClick={() => setIsOpen(!isOpen)}
            >
                <span>{selectedValues.length ? `${selectedValues.length} selected` : 'Select options'}</span>
                <span className="dropdown-arrow">{isOpen ? '▲' : '▼'}</span>
            </div>

            {isOpen && (
                <div className="dropdown-options">
                    {options.map(option => (
                        <label key={option[idField]} className="checkbox-option">
                            <span>{option[nameField]}</span>
                            <input
                                type="checkbox"
                                checked={selectedValues.includes(option[idField])}
                                onChange={() => {
                                    const newSelected = selectedValues.includes(option[idField])
                                        ? selectedValues.filter(id => id !== option[idField])
                                        : [...selectedValues, option[idField]];
                                    onChange(newSelected);
                                }}
                            />
                        </label>
                    ))}
                </div>
            )}
        </div>
    );
};

export default MultiSelectDropdown;