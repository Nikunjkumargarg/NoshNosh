import React from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import Navbar from './components/Navbar';
import HomePage from './pages/HomePage';
import AddIngredient from './pages/AddIngredient';
import EditIngredient from './pages/EditIngredient';
import './App.css';

function App() {
  return (
    <>
    {/* <div className="App">
      <header className="App-header">
        <h1>jai nosh</h1>
      </header>
    </div> */}
    <BrowserRouter>
      <Navbar/>
      <Routes>
        <Route path="/" element={(<HomePage />)} />
        <Route path="/HomePage" element={(<HomePage />)} /> 

        {/* pages  */}
        <Route path="/AddIngredient" element={<AddIngredient />} />
        <Route path="/EditIngredient" element={<EditIngredient />} />
      </Routes>
    </BrowserRouter>
    </>
  );
}

export default App;
