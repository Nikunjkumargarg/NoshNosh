import { useEffect, useState } from 'react';
import '../styles/Navbar.css'; 
import { API_BASE_URL_PRODUCTION, ENVIRONMENT, IS_ADMIN, LOGIN_TYPE_RECIPE } from '../data/constants';

const handleLogout = () => {
//   localStorage.removeItem('user');
  localStorage.setItem('isLoggedInRecipe', false);
  localStorage.removeItem('loginTypeRecipe');
  window.location.href = '/login';
};

const loginType = localStorage.getItem("loginTypeRecipe")

const Navbar = props => {
    const [dishesIndia, setDishesIndia] = useState([]);
    const [selectedDish, setSelectedDish] = useState('');

    const fetchData = async () => {
        const response = await fetch(`${API_BASE_URL_PRODUCTION}/all-dishes/info`);
        const dishes_india_info = await response.json();

        const dishes_india_map = dishes_india_info.map(dish => ({
            DishID: dish.DishID,
            DishName: dish.DishName
        })).sort((a, b) => a.DishName.localeCompare(b.DishName, "en-US", { sensitivity: 'base' }));
        setDishesIndia(dishes_india_map);
    }
    
    const handleImportDish = async (dishId) => {
        if(dishId === '') {
            alert('Please select a dish to copy');
            return;
        }
        try {
            if (window.confirm('Are you sure you want to copy this dish?')) {
                const response = await fetch(`${API_BASE_URL_PRODUCTION}/dishes-india-to-us-migrator?dishId=${dishId}`, {
                    method: 'POST', 
                });
                const data = await response.json();
                window.alert(data.message);
                console.log("data: ", data);
            }
        } catch (error) {
            console.error('Error copying dish:', error);
            alert(`Failed to copy dish. ${error}`);
        }
    }

    useEffect(() => {
        fetchData();
    }, []);


    return (
        <div className='navbar'>
            <div className='logo-container'>
                <img className="logo-img" src='https://amplify-noshapp-dev-124225-deployment.s3.ap-south-1.amazonaws.com/Test/nosh-logo.webp' alt='nosh logo' />
                <span className="version">6.0.0</span>
                <span className="user-role">
                    {LOGIN_TYPE_RECIPE === "us" ? "US" : 
                        LOGIN_TYPE_RECIPE === "test" ? "Test" : 
                            LOGIN_TYPE_RECIPE === "production" ? "Production" : "View-Only"}
                </span>
                <span className="count" title={`Published: ${props.publishedCount}/${props.unpublishedCount + props.publishedCount}`}>
                    Count
                </span>
            </div>
            <div className='menu'>
                <ul>
                    <li>
                        <a href="/">
                            {window.location.pathname == "/recipes" || window.location.pathname == "/" ? "Refresh" : "Home"}
                        </a>
                    </li>
                    {IS_ADMIN === true && loginType !='us' &&
                        <li><a href="/create">Create Recipe</a></li>}

                    {loginType != 'us' &&
                        <>
                            <li><a href="/marketing">Marketing</a></li>
                            <li><a href="/analyze">Analyze Recipe</a></li>
                        </>
                    }
                    <li>
                        {loginType == 'us' &&
                            <>
                                <select onChange={(e) => setSelectedDish(e.target.value)}>
                                    <option value="">Select a dish to import</option>
                                    {dishesIndia.map((dish) => (
                                        <option key={dish.DishID} value={dish.DishID}>
                                            {dish.DishName}
                                        </option>
                                    ))}
                                </select>
                                <button 
                                    onClick={() => handleImportDish(selectedDish)}
                                    className="copy-button"
                                >
                                    Import
                                </button>
                            </>
                        }
                    </li>
                    <li><button onClick={handleLogout} className="markButton logoutButton">Logout</button></li>
                </ul>
            </div>
        </div>
    );
}

export default Navbar;
