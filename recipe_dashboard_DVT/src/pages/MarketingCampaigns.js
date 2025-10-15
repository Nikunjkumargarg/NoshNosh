import React, { useState, useEffect } from 'react';
import Navbar from './Navbar';
import Sidebar from '../components/Sidebar';
import '../styles/MarketingAssets.css';
import { API_BASE_URL, API_KEY } from '../data/constants';
import Select from 'react-select';

const MarketingCampaigns = () => {
    const [dishes, setDishes] = useState([]);
    const [vegDishes, setVegDishes] = useState([]);
    const [carouselItems, setCarouselItems] = useState([]);
    const [unsavedChanges, setUnsavedChanges] = useState(false);

    const fetchCarouselData = () => {
        fetch(`${API_BASE_URL}/marketing-campaigns?CampaignId=1`, {
            method: 'GET',
            headers: { 'x-api-key': API_KEY }
        })
        .then(res => res.json())
        .then(res => {
            console.log(res);

            setCarouselItems(res[0].Data);
            console.log(res[0].Data);
        })
    }

    const fetchDishData = () => {
        fetch(`${API_BASE_URL}/all-dishes/info`, {
            method: 'GET',
            headers: { 'x-api-key': API_KEY }
        })
        .then(res => res.json())
        .then(res => {
            res = res.sort((a, b) => a.DishName.localeCompare(b.DishName));
            setDishes(res);
            setVegDishes(res.filter(dish => dish.Type === "Vegetarian"));
        })
        .catch(error => console.error('Error fetching recipes:', error));
    }

    useEffect(() => {
        fetchCarouselData();
        fetchDishData();
    }, []);

    const handleInputChange = (itemId, value, type) => {
        const dish = dishes.find(dish => dish.DishID === value);
        if (dish && !dish.isPublished) {
            window.alert("This dish is not published. Please publish it before adding it to the carousel.");
            return;
        }

        setCarouselItems(prevItems => ({
            ...prevItems,
            [type]: prevItems[type].map(item =>
                item.itemId === itemId ? { ...item, dishId: value } : item
            )
        }));
        setUnsavedChanges(true);
    };

    const handleSave = async() => {
        const allFilled = carouselItems.Veg.every(item => item.dishId !== '') &&
                          carouselItems.Any.every(item => item.dishId !== '');
        if (!allFilled) {
            alert('Please fill in all Dish IDs before saving.');
            return;
        }

        console.log('Saved items:', carouselItems);
        const response = await fetch(`${API_BASE_URL}/marketing-campaigns`, {
            method: 'PATCH',
            body: JSON.stringify({
                CampaignId: "1",
                Data: carouselItems
            })
        });
        if (response.ok) {
            alert('Carousel items saved successfully.');
            fetchCarouselData();
            setUnsavedChanges(false);
        } else {
            alert('Failed to save carousel items.');
        }
    };

    const handleSelectChange = (itemId, selectedOption, type) => {
        if (selectedOption) {
            handleInputChange(itemId, selectedOption.value, type);
        }
    };

    if(carouselItems.length == 0 || dishes.length == 0) {
        return (
            <>
                <Navbar />
                <Sidebar />
                <div className='loading-text'>Loading...</div>
            </>
        )
    }

    return (
        <>
            <Navbar />
            <Sidebar />
            <div className='marketing-assets'>
                <div className='categories marketing-content'>
                    <div className='table-carousel-container'>
                        <h1>Any (General Case)</h1>
                        <table className='carousel-table'>
                            <thead>
                                <tr>
                                    <th>Order</th>
                                    <th>Dish ID</th>
                                    <th>Dish Name</th>
                                    <th>Search and change</th>
                                </tr>
                            </thead>
                            <tbody>
                                {carouselItems.Any.map(item => (
                                    <tr key={item.itemId}>
                                        <td>{item.itemId}</td>
                                        <td>{item.dishId}</td>
                                        <td>{dishes.find((dish) => item.dishId === dish.DishID)?.DishName}</td>
                                        <td>
                                            <Select
                                                options={dishes.map(dish => ({
                                                    value: dish.DishID,
                                                    label: `${dish.DishName} | ${dish.DishID}`
                                                }))}
                                                onChange={(selectedOption) => handleSelectChange(item.itemId, selectedOption, 'Any')}
                                                placeholder="Search dish by Name or ID"
                                                value={dishes.find(dish => dish.DishID === item.dishId) ? {
                                                    value: item.dishId,
                                                    label: `${dishes.find(dish => dish.DishID === item.dishId).DishName} | ${item.dishId}`
                                                } : null}
                                            />
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>

                    <div className='table-carousel-container'>
                        <h1>Vegetarian</h1>
                        <table className='carousel-table'>
                            <thead>
                                <tr>
                                    <th>Order</th>
                                    <th>Dish ID</th>
                                    <th>Dish Name</th>
                                    <th>Search and change</th>
                                </tr>
                            </thead>
                            <tbody>
                                {carouselItems.Veg.map(item => (
                                    <tr key={item.itemId}>
                                        <td>{item.itemId}</td>
                                        <td>{item.dishId}</td>
                                        <td>{vegDishes.find((dish) => item.dishId === dish.DishID)?.DishName}</td>
                                        <td>
                                            <Select
                                                options={vegDishes.map(dish => ({
                                                    value: dish.DishID,
                                                    label: `${dish.DishName} | ${dish.DishID}`
                                                }))}
                                                onChange={(selectedOption) => handleSelectChange(item.itemId, selectedOption, 'Veg')}
                                                placeholder="Search dish by Name or ID"
                                                value={vegDishes.find(dish => dish.DishID === item.dishId) ? {
                                                    value: item.dishId,
                                                    label: `${vegDishes.find(dish => dish.DishID === item.dishId).DishName} | ${item.dishId}`
                                                } : null}
                                            />
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>

                    <div className='save-button-container'>
                        <button 
                            className='add-button' 
                            onClick={handleSave}
                            title="Save changes"
                        >
                            <span className='plus-icon'>Save</span>
                        </button>

                        {unsavedChanges && (
                            <div className='unsaved-message'>   
                                <p>Unsaved changes</p>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </>
    );
};

export default MarketingCampaigns;
