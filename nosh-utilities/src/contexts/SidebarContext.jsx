import React, { createContext, useState } from 'react';

// Create the context
export const SidebarContext = createContext();

// Create a provider component
export const SidebarProvider = ({ children }) => {
    const [selectedCategory, setSelectedCategory] = useState(null);

    return (
        <SidebarContext.Provider value={{ selectedCategory, setSelectedCategory }}>
            {children}
        </SidebarContext.Provider>
    );
};