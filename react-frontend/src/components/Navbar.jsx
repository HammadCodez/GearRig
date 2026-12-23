import { Link, NavLink } from 'react-router-dom';

export default function Navbar({ isStaff, authUser, onLogout }) {
    return (
        <nav id="navbar-wrapper" aria-label="Main">
            <div id="navbar-container">
                <div id="navbar-logo">
                    <Link to="/">GearRig</Link>
                </div>
                <ul id="navbar-links">
                    {!authUser && <li><NavLink to="/">HOME</NavLink></li>}
                    {!authUser && <li><a href="/#process-wrapper">SERVICES</a></li>}
                    <li><NavLink to="/catalogue">CATALOGUE</NavLink></li>
                    {isStaff ? (
                        <>
                            <li><NavLink to="/staff/dashboard">DASHBOARD</NavLink></li>
                            <li><NavLink to="/staff/stock">STOCK</NavLink></li>
                        </>
                    ) : (
                        <li><NavLink to="/cart">CART</NavLink></li>
                    )}
                    {authUser && !isStaff && (
                        <>
                            <li><NavLink to="/events">MY EVENTS</NavLink></li>
                            <li><NavLink to="/my-orders">MY ORDERS</NavLink></li>
                        </>
                    )}
                    {authUser
                        ? <li><button type="button" onClick={onLogout}>LOG OUT</button></li>
                        : <li><NavLink to="/login">LOGIN</NavLink></li>}
                </ul>
            </div>
        </nav>
    );
}
