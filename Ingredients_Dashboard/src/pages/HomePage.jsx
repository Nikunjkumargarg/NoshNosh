import React, { useState , useEffect } from 'react';
import './HomePage.css';
import { CSVLink } from 'react-csv';

function AllIngredients() {
    const [ingredients, setIngredients] = useState([]);

    useEffect(() => {
    fetch('https://a5morsuyy6.execute-api.ap-south-1.amazonaws.com/dev/all-ingredients')
        .then((response) => response.json())
        .then((data) => {
            data.sort((a,b) => a.id - b.id);
            console.log((data));
            setIngredients(data)
        })
        .catch((error) => {
            console.error('Error fetching data:', error);
        });
    }, []);
    
    const csvData = ingredients.map(item => ({
        ID: item.id,
        Name: item.name,
        Brand: item.Brand,
        Clove: item.clove,
        Cube: item.cube,
        Cup: item.cup,
        "Calories/gram" : item['Calories/gram'],
        "Display Unit": item["Display Unit"],
        GSISK: item.GSISK,
        Factor: item.factor,
        Gram: item.grams,
        "Ingredient Type": item["Ingredient Type"],
        "mL(s)": item.ml,
        "Shopping Unit": item["Shopping Unit"],
        Tbsp: item.tbsp,
        Tsp: item.tsp,
        Unit: item.unit,
        "Yield %": item["Yield %"],
        Pinch: item.pinch,
        Handful: item.handful,
        "Cup Precision": item.cupPrecision,
        "Tbsp Precision": item.tbspPrecision,
        "Tsp Precision": item.tspPrecision,
        "Unit Precision": item.unitPrecision,
    }));
    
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
                    </tr>
                </thead>
                <tbody>
                    {ingredients.map((item, index) => (
                        <tr key={index}>
                            <td>{item.id}</td>
                            <td>{item.name}</td>
                            <td>{item.Brand}</td>
                            <td>{item["Calories/gram"]}</td>
                            <td>{item.clove}</td>
                            <td>{item.cube}</td>
                            <td>{item.cup}</td>
                            <td>{item["Display Unit"]}</td>
                            <td>{item.GSISK}</td>
                            <td>{item.factor}</td>
                            <td>{item.grams}</td>
                            <td>{item["Ingredient Type"]}</td>
                            <td>{item.ml}</td>
                            <td>{item["Shopping Unit"]}</td>
                            <td>{item.tbsp}</td>
                            <td>{item.tsp}</td>
                            <td>{item.unit}</td>
                            <td>{item["Yield %"]}</td>
                            <td>{item.pinch}</td>
                            <td>{item.handful}</td>
                            <td>{item.cupPrecision}</td>
                            <td>{item.tbspPrecision}</td>
                            <td>{item.tspPrecision}</td>
                            <td>{item.unitPrecision}</td>
                        </tr>
                    ))}
                </tbody>
            </table> 
        </div>
    )
};

export default AllIngredients;