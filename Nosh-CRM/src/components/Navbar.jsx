import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import "../styles/Navbar.css";
import { canAccess } from "../services/AccessControl";

const handleLogout = () => {
  localStorage.removeItem("user");
  localStorage.removeItem("loginType");
  localStorage.setItem("isLoggedInCRM", false);
  window.location.href = "/login";
};

const Navbar = ({ loginType }) => {
  const [isScrolled, setIsScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      const scrollTop = window.scrollY;
      const isTop = scrollTop > 35;
      setIsScrolled(isTop);
    };

    window.addEventListener("scroll", handleScroll);

    return () => {
      window.removeEventListener("scroll", handleScroll);
    };
  }, []);

  return (
    <header className={isScrolled ? "navbar fixed" : "navbar"}>
      <div>
        <img
          className="navbar-brand"
          src="https://amplify-noshapp-dev-124225-deployment.s3.ap-south-1.amazonaws.com/Test/nosh-logo.webp"
          alt="nosh logo"
          height={30}
        />
        <a className="nav-link" style={{ marginLeft: "10px" }}>
          {loginType?.charAt(0).toUpperCase() +
            loginType?.substr(1).toLowerCase()}
        </a>
      </div>

      <ul className="navbar-nav">
        {canAccess(loginType, "home") && (
          <li className="nav-item">
            <Link to="/home" className="nav-link">
              Home
            </Link>
          </li>
        )}
        {canAccess(loginType, "serviceHome") && (
          <li className="nav-item">
            <Link to="/serviceHome" className="nav-link">
              Home
            </Link>
          </li>
        )}
        {canAccess(loginType, "diagnosisHome") && (
          <li className="nav-item">
            <Link to="/diagnosisHome" className="nav-link">
              Home
            </Link>
          </li>
        )}
        {canAccess(loginType, "devices") && (
          <li className="nav-item">
            <Link to="/devices" className="nav-link">
              Devices
            </Link>
          </li>
        )}
        {canAccess(loginType, "cookings") && (
          <li className="nav-item">
            <Link to="/cookings" className="nav-link">
              Cookings
            </Link>
          </li>
        )}
        {canAccess(loginType, "errors") && (
          <li className="nav-item">
            <Link to="/errors" className="nav-link">
              Errors
            </Link>
          </li>
        )}
        {canAccess(loginType, "replacement") && (
          <li className="nav-item">
            <Link to="/replacement" className="nav-link">
              Replacement
            </Link>
          </li>
        )}
        {canAccess(loginType, "analytics") && (
          <li className="nav-item">
            <Link to="/analytics" className="nav-link">
              Analytics
            </Link>
          </li>
        )}
        {canAccess(loginType, "deviceStatus") && (
          <li className="nav-item">
            <Link to="/deviceStatus" className="nav-link">
              Device Status
            </Link>
          </li>
        )}
        {canAccess(loginType, "inventory") && (
          <li className="nav-item">
            <Link to="/inventory" className="nav-link">
              Inventory
            </Link>
          </li>
        )}
        <li className="nav-item">
          <button onClick={handleLogout} className="logout-button">
            Logout
          </button>
        </li>
      </ul>
    </header>
  );
};

export default Navbar;
