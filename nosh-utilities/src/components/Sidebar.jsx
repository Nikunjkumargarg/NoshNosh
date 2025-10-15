import React, { useContext } from "react";
import "../styles/Sidebar.css";
import { useNavigate } from "react-router-dom";
import { SidebarContext } from "../contexts/SidebarContext";

const Sidebar = () => {
    const { selectedCategory, setSelectedCategory } = useContext(SidebarContext);
    const navigate = useNavigate();

    const handleCategoryClick = (categoryName) => {
        setSelectedCategory(categoryName);
        navigate(`/${categoryName.toLowerCase()}`);
    };

    const categories = [
        { name: "Dish", path: "/dish" },
        { name: "User", path: "/user" },
        { name: "Nosh", path: "/nosh" }
    ];

    return (
        <div className="sidebar">
            {categories.map((category) => (
                <button key={category.name} 
                        className={`sidebar-item ${selectedCategory === category.name ? "active" : ""}`} 
                        onClick={() => handleCategoryClick(category.name)}>
                    {category.name}
                </button>
            ))}
        </div>
    );
};

export default Sidebar;
