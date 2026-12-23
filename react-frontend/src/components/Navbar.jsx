import { Link } from 'react-router-dom';

export default function Navbar({isStaff}){
    return (
        <>
        <nav id="navbar-wrapper">
            <div id="navbar-container">
                <div id="navbar-logo">
                    <Link to="/">GearRig</Link>
                </div>
                <ul id="navbar-links">
                    <li><Link to="/">HOME</Link></li>
                    <li><a href="/#process-wrapper">SERVICES</a></li>
                    <li><Link to="/catalogue">CATALOGUE</Link></li>
                    <li><a href="/#contact">CONTACT</a></li>
                    <li>{isStaff ? (
                        <Link to="/staff/dashboard" className="nav-link">DASHBOARD</Link>
                        ) : (
                        <Link to="/cart" className="nav-link">CART</Link>
                    )}</li>
                    {isStaff && <li><Link to="/staff/stock" className="nav-link">STOCK</Link></li>}
                    <li><Link to="/login">LOGIN</Link></li>
                </ul>
            </div>
        </nav>
        </>
    )
} 