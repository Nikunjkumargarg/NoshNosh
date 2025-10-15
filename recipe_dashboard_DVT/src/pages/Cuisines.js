import React, { useEffect , useState } from 'react';
import { API_BASE_URL, API_BASE_URL_PRODUCTION , API_KEY } from '../data/constants';
import Navbar from './Navbar';
import Sidebar from '../components/Sidebar';
import '../styles/MarketingAssets.css';
import { v4 as uuidv4 } from 'uuid';
import { ENVIRONMENT } from '../data/constants';

const DishCuisines = () => {
    const [cuisines, setCuisines] = useState([]);
    const [dishes, setDishes] = useState([]);
    const [searchedDishes, setSearchedDishes] = useState([]);
    const [errorCuisine, setErrorCuisine] = useState(null);
    const [errorMessage, setErrorMessage] = useState('');
    const [imageFiles, setImageFiles] = useState({});
    const [unsavedCuisines, setUnsavedCuisines] = useState([]);
    const S3_BUCKET = (ENVIRONMENT === "production") ? "cuisines" : "cuisines-test";

    const fetchDishData = () => {
        fetch(`${API_BASE_URL}/all-dishes/info`, {
            method:'GET',
            headers: {'x-api-key': API_KEY}
        })
        .then(res => res.json())
        .then(res => {
            res = res.sort((a,b) => a.DishName.localeCompare(b.DishName));
            setDishes(res);
        })
        .catch(error => console.error('Error fetching recipes:', error));
    }

    const fetchImageUrl = async (CuisineId) => {
        try {
            const response = await fetch(`${API_BASE_URL_PRODUCTION}/presigned-url?bucket=${S3_BUCKET}&key=${CuisineId}.webp`, {
                method:'GET',
                headers: {'x-api-key': API_KEY},
            });
            if (!response.ok) {
                console.log(response);
                throw new Error('Network response was not ok');
            }
            const url = await response.json();
            console.log(url);
            return url;

        } catch (error) {
            console.error('Error fetching image URL:', error);
        }
    };

    const getAllCuisines = async () => {
        const response = await fetch(`${API_BASE_URL}/cuisines/all`);
        const data = await response.json();
        for (const cuisine of data) {
            cuisine.imageUrl = await fetchImageUrl(cuisine.CuisineId);
        }
        console.log("data: ", data);
        setCuisines(data);
    }

    const handleSearch = (e) => {
        const searchValue = e.target.value;
        const filteredDishes = dishes.filter((dish) => dish.DishName.toLowerCase().includes(searchValue.toLowerCase()) 
                                                        || dish.DishID.toLowerCase().includes(searchValue.toLowerCase()));
        setSearchedDishes(filteredDishes);
    }

    const markAsChanged = (categoryId) => {
        setUnsavedCuisines(prev => {
            const updated = new Set(prev);
            updated.add(categoryId);
            return Array.from(updated);
        });
    }

    const handleAddCuisine = () => {
        const newCuisineId = uuidv4();
        
        setCuisines(prev => [...prev, {
            CuisineId: newCuisineId,
            CuisineName: "",
            isActive: false,
            AssociatedDishes: []
        }]);

        setUnsavedCuisines(prev => [...prev, newCuisineId]);
        setTimeout(() => {
            const lastCuisine = document.querySelector('.cuisine:last-child');
            if (lastCuisine) {
                lastCuisine.scrollIntoView({ behavior: 'smooth' });
            }
        }, 100);
    };

    const handleRemoveDish = (dishId, cuisine) => {
        console.log(dishId, cuisine);
        const updatedCuisines = cuisines.map(cat => {
            if (cat.CuisineId === cuisine.CuisineId) {
                return {
                    ...cat,
                    AssociatedDishes: cat.AssociatedDishes.filter(dish => dish !== dishId)
                };
            }
            return cat;
        });
        setCuisines(updatedCuisines);
        markAsChanged(cuisine.CuisineId);
    };

    const handleAddDish = (dishId, cuisine) => {
        setErrorCuisine(null);
        setErrorMessage('');
        // console.log(dishId, cuisine);
        const updatedCuisines = cuisines.map(cat => {
            if (cat.CuisineId === cuisine.CuisineId) {
                if (!cat.AssociatedDishes.includes(dishId)) {
                    return {
                        ...cat,
                        AssociatedDishes: [...cat.AssociatedDishes, dishId]
                    };
                } else {
                    setErrorCuisine(cuisine);
                    setErrorMessage(`Dish already exists in this cuisine.`);
                }
            }
            return cat;
        });
        setCuisines(updatedCuisines);
        markAsChanged(cuisine.CuisineId);
    }

    const handleSaveCuisine = async (cuisine) => {
        console.log(cuisine);
        if (!cuisine.CuisineName.trim()) {
            window.alert("Please enter a cuisine name");
            return;
        }
    
        if (cuisine.AssociatedDishes.length === 0) {
            window.alert("Please add at least one dish to the cuisine");
            return;
        }

        if (imageFiles[cuisine.CuisineId]) {
            await uploadImageToS3(imageFiles[cuisine.CuisineId], cuisine.CuisineId);
        }
        try {
            delete cuisine.imageUrl;
            const response = await fetch(`${API_BASE_URL}/sub-cuisines/`, {
                method: 'PATCH',
                headers: { 'x-api-key': API_KEY },
                body: JSON.stringify(cuisine)
            })
            console.log(response);

            if (response.ok) {
                window.alert("Cuisine saved successfully");
                setUnsavedCuisines(prev => prev.filter(cat => cat !== cuisine.CuisineId));
                // getAllCuisines();
            }
        } catch (error) {
            window.alert("Error saving cuisine");
            console.error('Error saving cuisine:', error);
        }
    };

    const uploadImageToS3 = async (file, CuisineId) => {
        if (!file) {
            console.warn('No file provided for upload.');
            return;
        }

        try {
            const presignedUrlResponse = await fetch(`${API_BASE_URL_PRODUCTION}/presigned-url?bucket=${S3_BUCKET}&key=${CuisineId}.webp`, {
                method: 'PUT',
                headers: { 'x-api-key': API_KEY },
            });

            if (!presignedUrlResponse.ok) {
                throw new Error('Failed to get presigned URL');
            }

            const url = await presignedUrlResponse.json();
            if (!url) {
                console.error("Failed to get image URL");
                return;
            }

            const uploadResponse = await fetch(url, {
                method: 'PUT',
                body: file,
                headers: {
                    'Content-Type': file.type,
                },
            });

            if (!uploadResponse.ok) {
                throw new Error('Failed to upload image');
            }

            console.log('Image uploaded successfully');
        } catch (error) {
            console.error('Error uploading image:', error);
        }
    };

    const handleActiveStatusChange = (cuisine) => {
        if (unsavedCuisines.includes(cuisine.CuisineId)) {
            window.alert("Please save the cuisine before activating");
            return;
        }

        if (!cuisine.imageUrl && !imageFiles[cuisine.CuisineId] && !cuisine.isActive) {
            window.alert("Please add a cuisine image before activating");
            return;
        }

        const updatedCuisines = cuisines.map(cat => {
            if (cat.CuisineId === cuisine.CuisineId) {
                return { ...cat, isActive: !cat.isActive };
            }
            return cat;
        });
        setCuisines(updatedCuisines);
        markAsChanged(cuisine.CuisineId);
    }

    const handleCuisineNameChange = (newName, cuisine) => {
        // console.log(newName, cuisine);
        const updatedCuisines = cuisines.map(cat => {
            if (cat.CuisineId === cuisine.CuisineId) {
                return { ...cat, CuisineName: newName };
            }
            return cat;
        });
        setCuisines(updatedCuisines);
        markAsChanged(cuisine.CuisineId);
    }

    const handleImageChange = (e, cuisine) => {
        const file = e.target.files[0];
        if (file) {
            if(file.size > 150 * 1024) {
                window.alert("File can not be more than 150kb");
                return;
            }
            console.log(file);
            setImageFiles(prev => ({ ...prev, [cuisine.CuisineId]: file }));
        }
        markAsChanged(cuisine.CuisineId);
    };

    useEffect(() => {
        getAllCuisines();
        fetchDishData();
    }, []);

    return (
        <>
            <Navbar />
            <Sidebar />  
            <div className='marketing-assets'>
                <div className='categories marketing-content'>
                    <div className='topbar'>
                        <button 
                            className='add-button' 
                            onClick={handleAddCuisine}
                            title="Add new cuisine"
                        >
                            <span className='plus-icon'>New Cuisine</span>
                        </button>
                        <div className='stats'>
                            <p>Total Cuisines: <span className='stat-number'>{cuisines.length}</span></p>
                            <p>Active: <span className='stat-number'>{cuisines.filter(cat => cat.isActive).length}</span></p>
                        </div>
                    </div>

                    {cuisines.map((cuisine) => (
                        <div className='category' key={cuisine.CuisineId}>
                            <div className="section name-and-status">
                                <input 
                                    type="text"     
                                    value={cuisine.CuisineName} 
                                    onChange={(e) => handleCuisineNameChange(e.target.value, cuisine)} 
                                    className='category-name'
                                />
                                <br/>
                                <div>
                                    <button 
                                        className={`save-button ${cuisine.isActive ? "active" : "inactive"}`}
                                        onClick={() => handleActiveStatusChange(cuisine)}
                                    >
                                        {cuisine.isActive ? "Active" : "Inactive"}
                                    </button>
                                    
                                    <button 
                                        className='save-button' 
                                        onClick={() => handleSaveCuisine(cuisine)}
                                    >
                                        Save
                                    </button>
                                </div>
                            </div>

                            <div className='section image-preview'>
                                <div className="image-container">
                                    {cuisine.imageUrl && !imageFiles[cuisine.CuisineId] ? (
                                        <img 
                                            src={cuisine.imageUrl} 
                                            alt="No image"
                                            style={{ height: '100px', width: 'auto', marginBottom: '10px' }}
                                        />
                                    ) : imageFiles[cuisine.CuisineId] ? (
                                        <img 
                                            src={URL.createObjectURL(imageFiles[cuisine.CuisineId])} 
                                            alt="No image"
                                            style={{ height: '100px', width: 'auto', marginBottom: '10px' }}
                                        />
                                    ) : (
                                        <div style={{ height: '100px', marginBottom: '10px' }}></div>
                                    )}
                                </div>
                                <input 
                                    type="file"
                                    name="category_image" 
                                    accept="image/*"
                                    onChange={(e) => handleImageChange(e, cuisine)} 
                                />
                            </div>

                            <div className='section associated-items'>
                                {cuisine.AssociatedDishes.map((associatedDish) => (
                                    <div className='associated-item'>
                                        <div key={associatedDish}>{dishes.find(dish => dish.DishID == associatedDish)?.DishName}</div>
                                        <button 
                                            className='remove-item'
                                            onClick={() => handleRemoveDish(associatedDish, cuisine)}
                                        >
                                            x
                                        </button>
                                    </div>
                                ))}
                            </div>

                            <div className='section search-item'>
                                <input 
                                    type="text" 
                                    placeholder="Search dish by Name or ID" 
                                    onChange={handleSearch}
                                />
                                <select 
                                    onChange={(e) => handleAddDish(e.target.value, cuisine)}
                                    value=""
                                >
                                    <option value="" disabled></option>
                                    {searchedDishes.map((dish) => (
                                        <option key={dish.DishID} value={dish.DishID}>
                                            {dish.DishName} | {dish.DishID}
                                        </option>
                                    ))}
                                </select>
                                {errorCuisine===cuisine && <p className='error-message'>{errorMessage}</p>}
                                
                            </div>  
                            {unsavedCuisines.includes(cuisine.CuisineId) && <p className='unsaved-message'>Unsaved changes</p>}
                        </div>
                    ))}
                </div>
                
            </div>
        </>
    );
};

export default DishCuisines;