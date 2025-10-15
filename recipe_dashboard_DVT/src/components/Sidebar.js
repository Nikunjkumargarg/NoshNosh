import React, { useState } from 'react';
import '../styles/Sidebar.css';
import { useNavigate } from 'react-router-dom';

const Sidebar = () => {
    const [selectedTab, setSelectedTab] = useState('dish-categories');
    const navigate = useNavigate();

    const handleTabClick = (tabName, path) => {
        // console.log(`${tabName}`);
        setSelectedTab(null);   
        setSelectedTab(tabName);
        navigate(path);
    };

    return (
        <div className='marketing-sidebar'>
            <button 
                onClick={() => handleTabClick('dish-categories', '/marketing/dish-categories')}
                className={selectedTab === 'dish-categories' ? 'active' : ''}
            >
                Dish Categories
            </button>
            <button 
                onClick={() => handleTabClick('ingredient-categories', '/marketing/ingredient-categories')}
                className={selectedTab === 'ingredient-categories' ? 'active' : ''}
            >
                Ingredient Categories
            </button>
            <button 
                onClick={() => handleTabClick('cuisines', '/marketing/cuisines')}
                className={selectedTab === 'cuisines' ? 'active' : ''}
            >
                Cuisines
            </button>
            <button 
                onClick={() => handleTabClick('campaigns', '/marketing/campaigns')}
                className={selectedTab === 'campaigns' ? 'active' : ''}
            >
                Campaigns
            </button>
        </div>
    );
};

export default Sidebar;