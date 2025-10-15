import React from 'react'
import { Link } from 'react-router-dom';
import './Navbar.css';

export default function Navbar() {
  return (
    <nav className="navbar navbar-expand-lg bg-body-light">
        <div className="container-fluid">
            <Link className="navbar-brand" to="/HomePage">
                <img src="https://amplify-noshapp-dev-124225-deployment.s3.ap-south-1.amazonaws.com/Test/nosh-logo.webp" alt="NOSH" height="17"/>
                <span style={{fontSize: '17px' ,fontWeight: 'bold', color:'#ff5827', marginLeft:10}}> 1.3.0</span>
            </Link>
            <button className="navbar-toggler" type="button" data-bs-toggle="collapse" data-bs-target="#navbarSupportedContent" aria-controls="navbarSupportedContent" aria-expanded="false" aria-label="Toggle navigation">
                <span className="navbar-toggler-icon"></span>
            </button>
            <div className="collapse navbar-collapse" id="navbarSupportedContent">
                <ul className="navbar-nav me-auto mb-2 mb-lg-0">
                    <li className="nav-item ms-2">
                        <Link className="nav-link" aria-current="page" to="/AddIngredient">Add Ingredient</Link>
                    </li>
                    <li className="nav-item ms-2">
                        <Link className="nav-link" to="/EditIngredient">Edit Ingredient</Link>
                    </li>
                </ul>
                {/* <form className="d-flex" role="search">
                    <input className="form-control me-2" type="search" placeholder="Search" aria-label="Search"/>
                    <button className="btn btn-outline-success" type="submit">Search</button>
                </form> */}
            </div>
        </div>

        {/* <button className="btn btn-primary">
            <CSVLink data={csvData} filename={"ingredients.csv"}>
                Download CSV
            </CSVLink>
        </button> */}
    </nav>
  );
}
