import React, { useState , useEffect } from 'react';
import './HomePage.css';
import { CSVLink } from 'react-csv';

function AllIngredients() {
    const [ingredients, setIngredients] = useState([]);

    useEffect(() => {
    fetch('https://jg8v2ijd86.execute-api.ap-south-1.amazonaws.com/dev/all-ingredients', {
            method:'GET',
            headers: {'x-api-key': 'UCxyRaQ7FV64vu9jE9R7d5hyO3OkGl7vysWM01q3'}
        })
        .then((response) => response.json())
        .then((data) => {
            const customSort = (a, b) => {
                if (isNaN(a.id) && isNaN(b.id)) {           // Both are non-numeric, sort alphabetically
                    return a.id.localeCompare(b.id);
                } else if (isNaN(a.id)) {
                    return 1;
                } else if (isNaN(b.id)) {
                    return -1;
                }
                return parseInt(a.id) - parseInt(b.id);
            };
            data.sort(customSort);
            setIngredients(data)
        })
        .catch((error) => {
            console.error('Error fetching data:', error);
        });
    }, []);
    
    const csvData = ingredients.map(item => ({
        id: item.id,
        name: item.name,
        brand: item.brand,
        clove: item.clove,
        cube: item.cube,
        cup: item.cup,
        caloriesPerGram: item.caloriesPerGram,
        displayUnit: item.displayUnit,
        GSISK: item.GSISK,
        factor: item.factor,
        grams: item.grams,
        ingredientType: item.ingredientType,
        ml: item.ml,
        shoppingUnit: item.shoppingUnit,
        tbsp: item.tbsp,
        tsp: item.tsp,
        unit: item.unit,
        yieldPercentage: item.yieldPercentage,
        pinch: item.pinch,
        handful: item.handful,
        cupPrecision: item.cupPrecision,
        tbspPrecision: item.tbspPrecision,
        tspPrecision: item.tspPrecision,
        unitPrecision: item.unitPrecision,
        alternateNames: JSON.stringify(item.alternateNames),
        prepStyleImages: JSON.stringify(item.prepStyleImages)
    }));
    

    const [selectedAlternateNames, setSelectedAlternateNames] = useState(null);
    const toggleAlternateNames = (alternateNames) => {
        setSelectedAlternateNames(selectedAlternateNames === alternateNames ? null : alternateNames);
    };

    // const renderAlternateNamesDropdown = (alternateNames) => {
    //     if(alternateNames){
    //         return (
    //             <div>
    //                 {Object.entries(alternateNames).map(([language, value], index) => (
    //                     value && <p key={index}>{language}  -  {value}</p>
    //                 ))}
    //             </div>
    //         );
    //     };
    // }

    return (
        <div className="mt-1 ms-5 me-5">
            <div className="container my-2">
                <h2 className="all_ingredients">List of all Ingredients</h2>
                <div className ="download-data" style={{textAlign: "center"}}>
                    <button className="download-data-btn btn btn-success"  >
                        <CSVLink data={csvData} filename={"ingredients.csv"} className="download-data-btn">
                            Download data
                        </CSVLink>
                    </button>
                </div>  
            </div>
            <table className="table table-striped"> 
                <thead style={{ position: "sticky", top: 0, backgroundColor: "white" }}>
                    <tr>
                        <th>ID</th>
                        <th>Name</th>
                        <th>Brand</th>
                        <th>Calories/gram</th>
                        <th>Clove</th>
                        <th>Cube</th>
                        <th>Cup</th>
                        <th>Display Unit</th>
                        <th>GSISK</th>
                        <th>Factor</th>
                        <th>Gram</th>
                        <th>Ingredient Type</th>
                        <th>mL(s)</th>
                        <th>Shopping Unit</th>
                        <th>Tbsp</th>
                        <th>Tsp</th>
                        <th>Unit</th>
                        <th>Yeild %</th>
                        <th>Pinch</th>
                        <th>Handful</th>
                        <th>Cup Precision</th>
                        <th>Tbsp Precision</th>
                        <th>Tsp Precision</th>
                        <th>Unit Precision</th>
                        <th>Alternate Names</th>
                    </tr>
                </thead>
                <tbody>
                    {ingredients.map((item, index) => (
                        <tr key={index} onClick={() => toggleAlternateNames(item.alternateNames)}>
                            <td>{item.id}</td>
                            <td>{item.name}</td>
                            <td>{item.brand}</td>
                            <td>{item.caloriesPerGram}</td>
                            <td>{item.clove}</td>
                            <td>{item.cube}</td>
                            <td>{item.cup}</td>
                            <td>{item.displayUnit}</td>
                            <td>{item.GSISK}</td>
                            <td>{item.factor}</td>
                            <td>{item.grams}</td>
                            <td>{item.ingredientType}</td>
                            <td>{item.ml}</td>
                            <td>{item.shoppingUnit}</td>
                            <td>{item.tbsp}</td>
                            <td>{item.tsp}</td>
                            <td>{item.unit}</td>
                            <td>{item.yieldPercentage}</td>
                            <td>{item.pinch}</td>
                            <td>{item.handful}</td>
                            <td>{item.cupPrecision}</td>
                            <td>{item.tbspPrecision}</td>
                            <td>{item.tspPrecision}</td>
                            <td>{item.unitPrecision}</td>
                            <td>{selectedAlternateNames === item.alternateNames && (
                                <div className="dropdown">
                                    <div className="dropdown-content">
                                        {Object.entries(item.alternateNames).map(([language, value], index) => (
                                            value && <p key={index}>{language}: {value}</p>
                                        ))}
                                    </div>
                                </div>
                            )}</td>
                        </tr>
                    ))}
                </tbody>
            </table> 
        </div>
    )
};

export default AllIngredients;