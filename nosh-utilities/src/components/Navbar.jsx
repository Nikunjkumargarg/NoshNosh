import '../App.css'
import '../styles/Navbar.css'; 

const handleLogout = () => {
    console.log("Logout");
}

const Navbar = props => {
    return (
        <div className='navbar'>
            {/* <div className='logo'>
                <img className="logo-img" src='https://amplify-noshapp-dev-124225-deployment.s3.ap-south-1.amazonaws.com/Test/nosh-logo.webp' alt='nosh logo' />
            </div> */}
            <div className='title'>
                <p className="calligraphy">Nosh Utilities</p>
            </div>
            {/* <nav className='menu'>
                <ul>
                    <li>
                        <button onClick={handleLogout} className="markButton logoutButton">
                            <i className="fas fa-sign-out-alt"></i> Logout
                        </button>
                    </li>
                </ul>
            </nav> */}
        </div>
    );
}

export default Navbar;
