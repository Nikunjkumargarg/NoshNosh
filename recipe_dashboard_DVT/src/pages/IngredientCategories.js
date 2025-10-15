import React, { useEffect , useState } from 'react';
import { API_BASE_URL, API_BASE_URL_PRODUCTION } from '../data/constants';
import Navbar from './Navbar';
import Sidebar from '../components/Sidebar';
import '../styles/MarketingAssets.css';
import { v4 as uuidv4 } from 'uuid';
import { ENVIRONMENT, API_KEY } from '../data/constants';

const IngredientCategories = () => {
    const [categories, setCategories] = useState([]);
    const [ingredients, setIngredients] = useState([]);
    const [searchedIngredients, setSearchedIngredients] = useState([]);
    const [errorCategory, setErrorCategory] = useState(null);
    const [errorMessage, setErrorMessage] = useState('');
    const [imageFiles, setImageFiles] = useState({});
    const [unsavedCategories, setUnsavedCategories] = useState([]);
    const S3_BUCKET = (ENVIRONMENT === "production") ? "ingredient-categories" : "ingredient-categories-test";

    const fetchIngredientData = () => {
        fetch(`${API_BASE_URL_PRODUCTION}/all-ingredients`, {
            method: 'GET',
            headers: { 'x-api-key': API_KEY }
        })
        .then(response => response.json())
        .then(data => {
            const validIngredients = data.filter(ingredient => ingredient?.name && ingredient.id);
            setIngredients(validIngredients);
        })
        .catch(error => console.error('Error fetching ingredients:', error));
    }

    const fetchImageUrl = async (CategoryId) => {
        try {
            const response = await fetch(`${API_BASE_URL_PRODUCTION}/presigned-url?bucket=${S3_BUCKET}&key=${CategoryId}.webp`, {
                method:'GET',
                headers: {'x-api-key': API_KEY},
            });
            if (!response.ok) {
                console.log(response);
                throw new Error('Network response was not ok');
            }
            const url = await response.json();
            return url;
        } catch (error) {
            console.error('Error fetching image URL:', error);
        }
    };

    const getAllCategories = async () => {
        const response = await fetch(`${API_BASE_URL}/ingredient-categories/all`);
        const data = await response.json();
        for (const category of data) {
            category.imageUrl = await fetchImageUrl(category.CategoryId);
        }
        console.log("data: ", data);
        setCategories(data);
    }

    const handleSearch = (e) => {
        const searchValue = e.target.value;
        console.log(ingredients);
        const filteredIngredients = ingredients.filter((ingredient) => ingredient.name.includes(searchValue.toLowerCase()) 
                                                        || ingredient.id.includes(searchValue.toLowerCase()));
        setSearchedIngredients(filteredIngredients);
    }

    const markAsChanged = (categoryId) => {
        setUnsavedCategories(prev => {
            const updated = new Set(prev);
            updated.add(categoryId);
            return Array.from(updated);
        });
    }

    const handleAddCategory = () => {
        const newCategoryId = uuidv4();
        
        setCategories(prev => [...prev, {
            CategoryId: newCategoryId,
            CategoryName: "",
            isActive: false,
            AssociatedIngredients: [],
            isSearchable: true
        }]);

        setUnsavedCategories(prev => [...prev, newCategoryId]);
        setTimeout(() => {
            const lastCategory = document.querySelector('.category:last-child');
            if (lastCategory) {
                lastCategory.scrollIntoView({ behavior: 'smooth' });
            }
        }, 100);
    };

    const handleRemoveIngredient = (ingredientId, category) => {
        console.log(ingredientId, category);
        const updatedCategories = categories.map(cat => {
            if (cat.CategoryId === category.CategoryId) {
                return {
                    ...cat,
                    AssociatedIngredients: cat.AssociatedIngredients.filter(ingredient => ingredient !== ingredientId)
                };
            }
            return cat;
        });
        setCategories(updatedCategories);
        markAsChanged(category.CategoryId);
    };

    const handleAddIngredient = (ingredientId, category) => {
        setErrorCategory(null);
        setErrorMessage('');
        // console.log(ingredientId, category);
        const updatedCategories = categories.map(cat => {
            if (cat.CategoryId === category.CategoryId) {
                if (!cat.AssociatedIngredients.includes(ingredientId)) {
                    return {
                        ...cat,
                        AssociatedIngredients: [...cat.AssociatedIngredients, ingredientId]
                    };
                } else {
                    setErrorCategory(category);
                    setErrorMessage(`Ingredient already exists in this category.`);
                }
            }
            return cat;
        });
        setCategories(updatedCategories);
        markAsChanged(category.CategoryId);
    }

    const handleSaveCategory = async (category) => {
        console.log(category);
        if (!category.CategoryName.trim()) {
            window.alert("Please enter a category name");
            return;
        }
    
        if (category.AssociatedIngredients.length === 0) {
            window.alert("Please add at least one ingredient to the category");
            return;
        }

        if (imageFiles[category.CategoryId]) {
            await uploadImageToS3(imageFiles[category.CategoryId], category.CategoryId);
        }
        try {
            delete category.imageUrl;
            const response = await fetch(`${API_BASE_URL}/ingredient-categories/`, {
                method: 'PATCH',
                headers: { 'x-api-key': API_KEY },
                body: JSON.stringify(category)
            })
            console.log(response);

            if (response.ok) {
                window.alert("Category saved successfully");
                setUnsavedCategories(prev => prev.filter(cat => cat !== category.CategoryId));
            }
        } catch (error) {
            window.alert("Error saving category");
            console.error('Error saving category:', error);
        }
    };

    const uploadImageToS3 = async (file, CategoryId) => {
        if (!file) {
            console.warn('No file provided for upload.');
            return;
        }

        try {
            const presignedUrlResponse = await fetch(`${API_BASE_URL_PRODUCTION}/presigned-url?bucket=${S3_BUCKET}&key=${CategoryId}.webp`, {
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

    const handleActiveStatusChange = (category) => {
        // console.log(category);
        if (unsavedCategories.includes(category.CategoryId)) {
            window.alert("Please save the category before activating");
            return;
        }

        if (!category.imageUrl && !imageFiles[category.CategoryId] && !category.isActive) {
            window.alert("Please add a category image before activating");
            return;
        }

        const updatedCategories = categories.map(cat => {
            if (cat.CategoryId === category.CategoryId) {
                return { ...cat, isActive: !cat.isActive };
            }
            return cat;
        });
        setCategories(updatedCategories);
        markAsChanged(category.CategoryId);
    }

    const handleCategoryNameChange = (newName, category) => {
        // console.log(newName, category);
        const updatedCategories = categories.map(cat => {
            if (cat.CategoryId === category.CategoryId) {
                return { ...cat, CategoryName: newName };
            }
            return cat;
        });
        setCategories(updatedCategories);
        markAsChanged(category.CategoryId);
    }

    const handleImageChange = (e, category) => {
        const file = e.target.files[0];
        if (file) {
            if(file.size > 150 * 1024) {
                window.alert("File can not be more than 150kb");
                return;
            }
            console.log(file);
            setImageFiles(prev => ({ ...prev, [category.CategoryId]: file }));
        }
        markAsChanged(category.CategoryId);
    };

    useEffect(() => {
        getAllCategories();
        fetchIngredientData();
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
                            onClick={handleAddCategory}
                            title="Add new category"
                        >
                            <span className='plus-icon'>New Category</span>
                        </button>
                        <div className='stats'>
                            <p>Total Categories: <span className='stat-number'>{categories.length}</span></p>
                            <p>Active: <span className='stat-number'>{categories.filter(cat => cat.isActive).length}</span></p>
                        </div>
                    </div>

                    {categories.map((category) => (
                        <div className='category' key={category.CategoryId}>
                            <div className="section name-and-status">
                                <input 
                                    type="text" 
                                    value={category.CategoryName} 
                                    onChange={(e) => handleCategoryNameChange(e.target.value, category)} 
                                    className='category-name'
                                />
                                <br/>
                                <button 
                                    className={`save-button ${category.isActive ? "active" : "inactive"}`}
                                    onClick={() => handleActiveStatusChange(category)}
                                >
                                    {category.isActive ? "Active" : "Inactive"}
                                </button>
                                <button 
                                    className='save-button' 
                                    onClick={() => handleSaveCategory(category)}
                                >
                                    Save
                                </button>
                            </div>

                            <div className='section image-preview'>
                                {category.imageUrl && !imageFiles[category.CategoryId] && (
                                    <img 
                                        src={category.imageUrl} 
                                        alt="No image"
                                        style={{ height: '100px', width: 'auto' }}
                                    />
                                )}
                                {imageFiles[category.CategoryId] && (
                                    <img 
                                        src={URL.createObjectURL(imageFiles[category.CategoryId])} 
                                        alt="No image"
                                        style={{ height: '100px', width: 'auto' }}
                                    />
                                )}
                                <input 
                                    type="file"
                                    name="category_image" 
                                    label="Category Image" 
                                    onChange={(e) => handleImageChange(e, category)} 
                                />
                            </div>

                            <div className='section associated-items'>
                                {category.AssociatedIngredients.map((associatedIngredient) => (
                                    <div className='associated-item'>
                                        <div key={associatedIngredient}>{ingredients.find(ingredient => ingredient.id == associatedIngredient)?.name}</div>
                                        <button 
                                            className='remove-item'
                                            onClick={() => handleRemoveIngredient(associatedIngredient, category)}
                                        >
                                            x
                                        </button>
                                    </div>
                                ))}
                            </div>

                            <div className='section search-item'>
                                <input 
                                    type="text" 
                                    placeholder="Search ingredient by Name or ID" 
                                    onChange={handleSearch}
                                />
                                <select 
                                    onChange={(e) => handleAddIngredient(e.target.value, category)}
                                    value=""
                                >
                                    <option value="" disabled></option>
                                    {searchedIngredients.map((ingredient) => (
                                        <option key={ingredient.id} value={ingredient.id}>
                                            {ingredient.name} | {ingredient.id}
                                        </option>
                                    ))}
                                </select>
                                {errorCategory===category && <p className='error-message'>{errorMessage}</p>}
                            </div>  
                            {unsavedCategories.includes(category.CategoryId) && <p className='unsaved-message'>Unsaved changes</p>}
                        </div>
                    ))}
                </div>
            </div>
        </>
    );
};

export default IngredientCategories;