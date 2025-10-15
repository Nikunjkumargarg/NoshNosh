import React, { useState, useEffect } from 'react';
import './ImageBlock.css';
// import { fetchPrepStyles } from '../data/Constants';

function ImageBlock({ id, style, image: initialImage, onStyleChange, onImageUpload, onAdd, onDelete, usedStyles }) {
    const [selectedStyle, setSelectedStyle] = useState(style|| 'Select Style');
    const [image, setImage] = useState(initialImage || null);
    const [prepStyles, setPrepStyles] = useState(null);
    const [forceRender, setForceRender] = useState(false);

    useEffect(() => {
        const fetchPrepStyles = async () => {
            try {
                const response = await fetch('https://jg8v2ijd86.execute-api.ap-south-1.amazonaws.com/dev/preparation-styles', {
                    method:'GET',
                    headers: {'x-api-key': 'UCxyRaQ7FV64vu9jE9R7d5hyO3OkGl7vysWM01q3'}
                });
                const data = await response.json();

                const filteredStyles = data
                // .filter(item => !usedStyles.includes(item.Key));
                const prepStylesMap = filteredStyles.reduce((map, item) => {
                    map[item.Key] = item.DisplayValue;
                    return map;
                }, {});
                setPrepStyles(prepStylesMap);
            } catch (error) {
                console.error('Error fetching preparation styles:', error);
            }
        };
        fetchPrepStyles();
    }, []);

    const handleStyleSelection = (style) => {
        // console.log("Style ", style)
        setSelectedStyle(style);
        // console.log("Style2 ", selectedStyle)
        onStyleChange(id, style); // Notify parent component about style change
    };

    const handleImageUpload = (e) => {
        const file = e.target.files[0];
        if (!file) {
            console.error('No file selected.');
            return;   
        }
        
        if (!(file instanceof Blob)) {
            console.error('Selected file is not a Blob object.');
            return;
        }

        try {
            const imageUrl = URL.createObjectURL(file);
            setImage(imageUrl);
            onImageUpload(id, imageUrl); // Notify parent component about image upload
        } catch (error) {
            console.error('Error creating object URL:', error);
        }
    };

    const handleDelete = () => {
        onDelete(id); // Notify parent component to delete this block
        setForceRender(prevState => !prevState);
    };

    const handleAdd = () => {
        onAdd(); // Notify parent component to add a new block
    };
    
    return (
        <div className="image-block">
            <div className="image-container">
                <select
                    className="prep-style-select"
                    value={selectedStyle}
                    onChange={(e) => handleStyleSelection(e.target.value)}
                >
                    <option key="Select Style" value="Select Style" disabled>Select Style</option>
                    {prepStyles && Object.keys(prepStyles).map(key => (
                        <option key={key} value={key} disabled={usedStyles.includes(key)}>
                            {prepStyles[key]}
                        </option>
                    ))}
                </select>
                
                <input
                    type="file"
                    accept="image/*"
                    onChange={handleImageUpload}
                />
                {image && (
                    <div className="selected-image">
                        <img src={image} alt="Selected Style" />
                    </div>
                )}
            </div>
            
            <div className="button-container">
                <button type="button" onClick={handleAdd}>Add</button>
                <button type="button" onClick={handleDelete}>Delete</button>
            </div>
        </div>
    );
}

export default ImageBlock;
