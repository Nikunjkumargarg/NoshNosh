import React, { useState } from 'react';
import './EditIngredient.css';

function EditIngredient() {
    const [ingredient, setIngredient] = useState({
        id: '' ,
        name: '',
        Brand: '',
        'Calories/gram': '',
        clove: '',
        cube: '',
        cup: '',
        'Display Unit': 'grams',
        factor: '',
        grams: '',
        GSISK: '',
        'Ingredient Type': '',
        ml: '',
        'Shopping Unit': 'grams',
        tbsp: '',
        tsp: '',
        unit: '',
        'Yield %': '100%',
        pinch: '',
        handful: '',
        cupPrecision: '',
        tbspPrecision: '',
        tspPrecision: '',
        unitPrecision: ''
    });

    const [IdDontExistsError, setIdDontExistsError] = useState(true);
    const [firstTime, setfirstTime] = useState(true);
    const [idCheckCompleted, setIdCheckCompleted] = useState(false);
    const [showSuccessMessage, setShowSuccessMessage] = useState(false);

    const resetForm = () => {
        setIngredient({
            id: '',
        });
        setIdDontExistsError(true);
        setShowSuccessMessage(false);
        setfirstTime(true);
        setIdCheckCompleted(false);
    };

    const handleInputChange = (e) => {
        const { name, value } = e.target;
        setIngredient((prevIngredient) => ({
            ...prevIngredient,
            [name]: value,
        }));
    };

    const handleCheckId = async () => {
        try {
            const queryParams = new URLSearchParams({ id: ingredient.id });
            const url = `https://a5morsuyy6.execute-api.ap-south-1.amazonaws.com/dev/ingredient-test/?${queryParams}`;
            
            const response = await fetch(url);
            const data = await response.json();
            console.log(data[0])

            if (typeof(data[0])  == "undefined" ) {
                console.log("does not exist");
                setIdDontExistsError(true);
                setfirstTime(false)
            } else {
                setIngredient(data[0]);
                setIdDontExistsError(false);
                setShowSuccessMessage(true);
                setTimeout(() => {
                    setShowSuccessMessage(false); 
                }, 2000);
                setIdCheckCompleted(true);
            }
        } 
        catch (error) {
            console.error('Error checking ID:', error);
        }
    };

    const handleSaveChanges = async () => {
        const isValidPercentage = (percentage) =>{
            const percentageRegex = /^(100(\.0{1,2})?|\d{1,2}(\.\d{1,2})?)%$/;
            return percentageRegex.test(percentage);
        }

        try 
        {
            if (isNaN(parseFloat(ingredient["Yield %"])) || ingredient["Yield %"].trim() === "" || ingredient["Yield %"].trim() === "NaN%")
                window.alert("The value of Yield % should not be empty");

            else if (!isValidPercentage(ingredient["Yield %"]))
                window.alert("Invalid Yield %");

            else if(parseFloat(ingredient[ingredient["Shopping Unit"]]) !== 1.00)
                window.alert("The value of corresponding shopping unit should be 1")           

            else if (isNaN(parseFloat(ingredient["factor"])) || ingredient["factor"].trim() === "")
                window.alert("The value of Factor should not be empty");

            else if (ingredient["Calories/gram"].trim() === "")
                window.alert("Please fill Calories/gram");

            else if (ingredient["Ingredient Type"].trim() === "")
                window.alert("Please fill ingredient type");

            else{
                console.log('submiting')

                if(window.confirm("Please click OK to continue"))
                {
                    fetch('https://a5morsuyy6.execute-api.ap-south-1.amazonaws.com/dev/ingredient-test/', 
                    {
                        method: 'PATCH',
                        body: JSON.stringify(ingredient),
                    })
                    .then(function(res){ return res.json(); })
                    .then(function(data){ 
                        console.log( data ? JSON.stringify( data ) : {}); 
                        alert(data["Message"]) 
                        if(data["Message"] === "SUCCESS")
                            resetForm();
                    })
                }
            }
        } 
        catch (error) {
            console.error('Error:', error);
        }
    };

    const calculateFactor = (disp_unit, shop_unit, grams, cup, cube, clove, ml, tbsp, tsp, unit ) => {
        const ingredient_obj =  { grams, cup, cube, clove, ml, tbsp, tsp, unit };
        let calculatedFactor = "1.00";

        console.log(ingredient_obj)

        if(disp_unit == shop_unit)
            calculatedFactor= "1.00"
        else
            calculatedFactor = (parseFloat(ingredient_obj[disp_unit]) / parseFloat(ingredient_obj[shop_unit])).toFixed(2);
        
        setIngredient(prevIngredient => ({
          ...prevIngredient,
          factor: calculatedFactor.toString()
        }));
    };

    const [yieldError, setYieldError] = useState(false)
    const fillYield = (shop_unit, grams, cup, cube, clove, ml, tbsp, tsp, unit ) => {
        const ingredient_obj =  { grams, cup, cube, clove, ml, tbsp, tsp, unit };
        if(parseFloat(ingredient_obj[shop_unit]) > 1.00){
            window.alert("The value of corresponding shopping unit cant be greater than 1")
            setYieldError(true)
        }
        else{
            setIngredient(prevIngredient => ({
                ...prevIngredient,
                "Yield %": (parseFloat(ingredient_obj[shop_unit])*100).toFixed(2) + "%"
            }));
            setYieldError(false)
        }
    }


    return (
        <div className="container my-2">
        <h2 className="edit_ingredient">Edit Ingredient</h2>
        <form>
        <label htmlFor="id" className="form-label">ID</label>
            <div className="d-flex col-md-6 mb-3" role="search">
                <input type="text" className="form-control" id="id" name="id" value={ingredient.id} onChange={handleInputChange} required={true} disabled={idCheckCompleted} placeholder='Enter ID of the Ingredient to edit'/>
                <button type="button" className="btn btn-success ms-3 text-nowrap" onClick={handleCheckId} disabled={idCheckCompleted}>Check ID</button>
            </div>
            {IdDontExistsError && !firstTime &&(
                <div className="alert alert-danger" role="alert">
                    Ingredient with this ID don't exist. Please check again.
                </div>
            )}
            {showSuccessMessage && (
            <div className="alert alert-success" role="success">
                ID check successful
            </div>
            )}

            {!IdDontExistsError && (
                <>
                <div className="row">
                    <div className="col-md-4 mb-3">
                        <label htmlFor="name" className="form-label">Name</label>
                        <input type="text" className="form-control" id="name" name="name" value={ingredient.name} onChange={handleInputChange} required={true} disabled={idCheckCompleted}/>
                    </div>
                    <div className="col-md-4 mb-3">
                        <label htmlFor="GSISK" className="form-label">GSISK</label>
                        <input type="text" className="form-control" id="GSISK" name="GSISK" value={ingredient.GSISK} onChange={handleInputChange} disabled={idCheckCompleted} />
                    </div>
                    <div className="col-md-4 mb-3">
                        <label htmlFor="Brand" className="form-label">Brand</label>
                        <input type="text" className="form-control" id="Brand" name="Brand" value={ingredient.Brand} onChange={handleInputChange} />
                    </div>
                </div>

                <div className="row">
                    <div className="col-md-3 mb-3">
                        <label htmlFor="CaloriesPerGram" className="form-label">Calories per Gram</label>
                        <input type="text" className="form-control" id="CaloriesPerGram" name="Calories/gram" value={ingredient['Calories/gram']} 
                                onChange={handleInputChange}/>
                    </div>

                    <div className="col-md-3 mb-3">
                        <label htmlFor="clove" className="form-label">Clove</label>
                        <input type="number" className="form-control" id="clove" name="clove" value={ingredient.clove} onChange={(e) => {
                            handleInputChange(e);
                            calculateFactor(ingredient['Display Unit'], ingredient['Shopping Unit'], ingredient['grams'], ingredient['cup'],
                                            ingredient['cube'], e.target.value, ingredient['ml'], ingredient['tbsp'], ingredient['tsp'], ingredient['unit']);
                            // fillYield(ingredient['Shopping Unit'], ingredient['grams'],  ingredient['cup'],
                            //                 ingredient['cube'], e.target.value, ingredient['ml'], ingredient['tbsp'], ingredient['tsp'], ingredient['unit']);
                        }}/>
                    </div>

                    <div className="col-md-3 mb-3">
                        <label htmlFor="cube" className="form-label">Cube</label>
                        <input type="number" className="form-control" id="cube" name="cube" value={ingredient.cube} onChange={(e) => {
                            handleInputChange(e);
                            calculateFactor(ingredient['Display Unit'], ingredient['Shopping Unit'], ingredient['grams'], ingredient['cup'],
                                            e.target.value, ingredient['clove'], ingredient['ml'], ingredient['tbsp'], ingredient['tsp'], ingredient['unit']);
                            // fillYield(ingredient['Shopping Unit'], ingredient['grams'],  ingredient['cup'],
                            //                 e.target.value, ingredient['clove'], ingredient['ml'], ingredient['tbsp'], ingredient['tsp'], ingredient['unit']);
                        }}/>
                    </div>

                    <div className="col-md-3 mb-3">
                        <label htmlFor="cup" className="form-label">Cup</label>
                        <input type="number" className="form-control" id="cup" name="cup" value={ingredient.cup} onChange={(e) => {
                            handleInputChange(e);
                            calculateFactor(ingredient['Display Unit'], ingredient['Shopping Unit'], ingredient['grams'], e.target.value,
                                            ingredient['cube'], ingredient['clove'], ingredient['ml'], ingredient['tbsp'], ingredient['tsp'], ingredient['unit']);
                        }}/>
                    </div>
                </div>


                <div className="row">
                    <div className="col-md-3 mb-3">
                        <label htmlFor="DisplayUnit" className="form-label">Display Unit</label>
                        <select className="form-select" id="DisplayUnit" name="Display Unit" value={ingredient['Display Unit']} onChange={(e) => {
                            handleInputChange(e);
                            calculateFactor(e.target.value, ingredient['Shopping Unit'], ingredient['grams'], ingredient['cup'],
                                            ingredient['cube'], ingredient['clove'], ingredient['ml'], ingredient['tbsp'], ingredient['tsp'], ingredient['unit']);
                        }}>
                            <option value="grams">grams</option>
                            <option value="ml">ml</option>
                            <option value="tbsp">tbsp</option>
                            <option value="tsp">tsp</option>
                            <option value="cup">cup</option>
                            <option value="unit">unit</option>
                            <option value="cup">cube</option>
                            <option value="unit">clove</option>
                        </select>
                    </div>

                    <div className="col-md-3 mb-3">
                        <label htmlFor="factor" className="form-label">Factor</label>
                        <input type="number" className="form-control" id="factor" name="factor" value={ingredient.factor} disabled={true} onChange={handleInputChange}/>
                    </div>
                    <div className="col-md-3 mb-3">
                        <label htmlFor="grams" className="form-label">Grams</label>
                        <input type="number" className="form-control" id="grams" name="grams" value={ingredient.grams} onChange={(e) => {
                            handleInputChange(e);
                            calculateFactor(ingredient['Display Unit'], ingredient['Shopping Unit'], e.target.value, ingredient['cup'],
                                            ingredient['cube'], ingredient['clove'], ingredient['ml'], ingredient['tbsp'], ingredient['tsp'], ingredient['unit']);
                            // fillYield(ingredient['Shopping Unit'], e.target.value,  ingredient['cup'],
                            //                 ingredient['cube'], ingredient['clove'], ingredient['ml'], ingredient['tbsp'], ingredient['tsp'], ingredient['unit']);
                        }}/>
                    </div>

                    <div className="col-md-3 mb-3">
                        <label htmlFor="IngredientType" className="form-label">Ingredient Type</label>
                        <input type="text" className="form-control" id="IngredientType" name="Ingredient Type" value={ingredient['Ingredient Type']} onChange={handleInputChange} />
                    </div>
                </div>


                <div className="row">
                    <div className="col-md-4 mb-3">
                        <label htmlFor="ml" className="form-label">Milliliters</label>
                        <input type="number" className="form-control" id="ml" name="ml" value={ingredient.ml} onChange={(e) => {
                            handleInputChange(e);
                            calculateFactor(ingredient['Display Unit'], ingredient['Shopping Unit'], ingredient['grams'], ingredient['cup'],
                                            ingredient['cube'], ingredient['clove'], e.target.value, ingredient['tbsp'], ingredient['tsp'], ingredient['unit']);
                            // fillYield(ingredient['Shopping Unit'], ingredient['grams'], ingredient['cup'],
                            //                 ingredient['cube'], ingredient['clove'], e.target.value, ingredient['tbsp'], ingredient['tsp'], ingredient['unit']);
                        }}/>
                    </div>

                    <div className="col-md-4 mb-3">
                        <label htmlFor="ShoppingUnit" className="form-label">Shopping Unit</label>
                        <select className="form-select" id="ShoppingUnit" name="Shopping Unit" value={ingredient['Shopping Unit']} onChange={(e) => {
                            
                            calculateFactor(ingredient['Display Unit'], e.target.value, ingredient['grams'], ingredient['cup'],
                                            ingredient['cube'], ingredient['clove'], ingredient['ml'], ingredient['tbsp'], ingredient['tsp'], ingredient['unit']);
                            // fillYield(e.target.value, ingredient['grams'], ingredient['cup'],
                            // ingredient['cube'], ingredient['clove'], ingredient['ml'], ingredient['tbsp'], ingredient['tsp'], ingredient['unit']);
                            handleInputChange(e);
                        }}>
                            <option value="grams">grams</option>
                            <option value="ml">ml</option>
                            <option value="unit">unit</option>
                            <option value="cube">cube</option>
                            <option value="clove">clove</option>
                        </select>
                    </div>
                    
                    <div className="col-md-4 mb-3" style={{ borderColor: yieldError ? 'red' : 'initial' }}>
                        <label htmlFor="YieldPercentage" className="form-label">Yield Percentage</label>
                        <input type="text" className="form-control" id="YieldPercentage" name="Yield %" value={yieldError ? "NaN%" : ingredient['Yield %']} onChange={(e) => {
                            handleInputChange(e)}}/> 
                    </div>
                </div>


                <div className="row">
                    <div className="col-md-4 mb-3">
                        <label htmlFor="tbsp" className="form-label">Tablespoons</label>
                        <input type="number" className="form-control" id="tbsp" name="tbsp" value={ingredient.tbsp} onChange={(e) => {
                            handleInputChange(e);
                            calculateFactor(ingredient['Display Unit'], ingredient['Shopping Unit'], ingredient['grams'], ingredient['cup'],
                                            ingredient['cube'], ingredient['clove'], ingredient['ml'], e.target.value, ingredient['tsp'], ingredient['unit']);
                        }}/>
                    </div>

                    <div className="col-md-4 mb-3">
                        <label htmlFor="tsp" className="form-label">Teaspoons</label>
                        <input type="number" className="form-control" id="tsp" name="tsp" value={ingredient.tsp} onChange={(e) => {
                            handleInputChange(e);
                            calculateFactor(ingredient['Display Unit'], ingredient['Shopping Unit'], ingredient['grams'], ingredient['cup'],
                                            ingredient['cube'], ingredient['clove'], ingredient['ml'], ingredient['tbsp'], e.target.value, ingredient['unit']);
                        }}/>
                    </div>

                    <div className="col-md-4 mb-3">
                        <label htmlFor="unit" className="form-label">Unit</label>
                        <input type="number" className="form-control" id="unit" name="unit" value={ingredient.unit} onChange={(e) => {
                            handleInputChange(e);
                            calculateFactor(ingredient['Display Unit'], ingredient['Shopping Unit'], ingredient['grams'], ingredient['cup'],
                                            ingredient['cube'], ingredient['clove'], ingredient['ml'], ingredient['tbsp'], ingredient['tsp'], e.target.value);
                            // fillYield(ingredient['Shopping Unit'], ingredient['grams'], ingredient['cup'],
                            //             ingredient['cube'], ingredient['clove'], ingredient['ml'], ingredient['tbsp'], ingredient['tsp'], e.target.value);
                        }}/>
                    </div>
                </div>


                <div className="row">
                    <div className="col-md-4 mb-3">
                        <label htmlFor="pinch" className="form-label">Pinch</label>
                        <input type="text" className="form-control" id="pinch" name="pinch" value={ingredient.pinch} onChange={handleInputChange} />
                    </div>

                    <div className="col-md-4 mb-3">
                        <label htmlFor="handful" className="form-label">Handful</label>
                        <input type="text" className="form-control" id="handful" name="handful" value={ingredient.handful} onChange={handleInputChange} />
                    </div>

                    <div className="col-md-4 mb-3">
                        <label htmlFor="cupPrecision" className="form-label">Cup Precision</label>
                        <input type="text" className="form-control" id="cupPrecision" name="cupPrecision" value={ingredient.cupPrecision} onChange={handleInputChange} />
                    </div>
                </div>


                <div className="row">
                    <div className="col-md-4 mb-3">
                        <label htmlFor="tbspPrecision" className="form-label">Tbsp Precision</label>
                        <input type="text" className="form-control" id="tbspPrecision" name="tbspPrecision" value={ingredient.tbspPrecision} onChange={handleInputChange} />
                    </div>

                    <div className="col-md-4 mb-3">
                        <label htmlFor="tspPrecision" className="form-label">Tsp Precision</label>
                        <input type="text" className="form-control" id="tspPrecision" name="tspPrecision" value={ingredient.tspPrecision} onChange={handleInputChange} />
                    </div>
                    
                    <div className="col-md-4 mb-3">
                        <label htmlFor="unitPrecision" className="form-label">Unit Precision</label>
                        <input type="text" className="form-control" id="unitPrecision" name="unitPrecision" value={ingredient.unitPrecision} onChange={handleInputChange} />
                    </div>
                </div>


                <div style={{textAlign: "center"}}>                
                    <button type="button" className="btn btn-success" onClick={handleSaveChanges}>Save Changes</button>
                </div>
            </>
        )}
        </form>
        </div>
    );
}

export default EditIngredient;