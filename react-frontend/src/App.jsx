import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { useCallback, useEffect, useState } from 'react';

import { fetchProducts } from './services/productApi.js';
import { postCheckout } from './services/checkoutApi.jsx';
import { fetchCurrentUser, logoutUser } from './services/authApi.js';

import Home from './pages/Home.jsx'
import Login from './pages/Login.jsx';
import Register from './pages/Register.jsx';
import Catalogue from './pages/Catalogue.jsx';
import Cart from './pages/Cart.jsx';
import MyOrders from './pages/MyOrders.jsx';
import Events from './pages/Events.jsx';
import NotFound from './pages/NotFound.jsx';
import StaffDashboard from './pages/StaffDashboard.jsx';
import StaffOrder from './pages/StaffOrder.jsx';
import StaffStock from './pages/StaffStock.jsx';
import LoadingSpinner from './components/LoadingSpinner.jsx';

const CART_KEY = 'gearrig_cart';

// The saved cart may be missing, broken or edited by hand, so keep only valid lines
function loadCart() {
	try {
		const saved = JSON.parse(localStorage.getItem(CART_KEY));
		return saved
			.filter((item) => Number.isInteger(item?.id) && Number.isInteger(item?.quantity) && item.quantity > 0)
			.map(({ id, quantity }) => ({ id, quantity }));
	} catch {
		return [];
	}
}

export default function App() {
	const [products, setProducts] = useState([]);
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState(null);

	const [cartItems, setCartItems] = useState(loadCart);
	const [authUser, setAuthUser] = useState(null);
	const [authReady, setAuthReady] = useState(false);

	const isStaff = authUser?.role === 'staff';

	const loadProducts = useCallback(async () => {
		try {
			setProducts(await fetchProducts());
			setError(null);
		} catch (err) {
			setError(err.message);
		} finally {
			setLoading(false);
		}
	}, []);

	useEffect(() => {

		loadProducts();
	}, [loadProducts]);

	// Restore the login after a page refresh. Protected pages wait for the answer.
	useEffect(() => {
		let active = true;
		fetchCurrentUser().then(({ ok, data }) => {
			if (!active) return;
			if (ok) setAuthUser(data.user);
			setAuthReady(true);
		});
		return () => { active = false; };
	}, []);

	useEffect(() => {
		localStorage.setItem(CART_KEY, JSON.stringify(cartItems));
	}, [cartItems]);

	async function handleLogout() {
		const { ok, data } = await logoutUser();
		if (!ok) {
			window.alert(`Could not log out. ${data.error}`);
			return;
		}
		setAuthUser(null);
		setCartItems([]);
	}

	async function handleSubmitCheckout({ eventId, returnDate }) {
		const result = await postCheckout({ items: cartItems, returnDate, eventId });
		if (result.ok) setCartItems([]);
		if (result.status === 401) setAuthUser(null); // the session ended
		await loadProducts(); // stock changed, or was already different from what was shown
		return result;
	}

	const stockOf = (prodId) => products.find((product) => product.prod_id === prodId)?.amount_stock ?? 0;

	// Adds or removes units and stays between 0 and the available stock
	function changeQuantity(prodId, change) {
		setCartItems((prev) => {
			const current = prev.find((item) => item.id === prodId)?.quantity ?? 0;
			const quantity = change > 0 ? Math.min(current + change, stockOf(prodId)) : current + change;
			if (quantity <= 0) return prev.filter((item) => item.id !== prodId);
			if (current === 0) return [...prev, { id: prodId, quantity }];
			return prev.map((item) => (item.id === prodId ? { ...item, quantity } : item));
		});
	}

	function cartItemRemove(prodId) {
		setCartItems((prev) => prev.filter((item) => item.id !== prodId));
	}

	const shared = { isStaff, authUser, onLogout: handleLogout };

	// Guards improve navigation only. The server checks every request itself.
	function guard(role, page) {
		if (!authReady) return <main className="page-loading" role="status"><p>Loading...</p><LoadingSpinner /></main>;
		if (role === 'staff') return isStaff ? page : <Navigate to="/staff/login" replace />;
		if (isStaff) return <Navigate to="/staff/dashboard" replace />;
		return authUser ? page : <Navigate to="/login" replace />;
	}

	function guestOnly(page) {
		if (!authUser) return page;
		if (isStaff) return <Navigate to="/staff/dashboard" replace />;
		return <Navigate to={cartItems.length > 0 ? '/cart' : '/catalogue'} replace />;
	}

	return (
		<BrowserRouter>
			<Routes>
				<Route path="/" element={<Home {...shared} />} />
				<Route path="/login" element={guestOnly(<Login {...shared} key="user" mode="user" onAuthSuccess={setAuthUser} />)} />
				<Route path="/staff/login" element={guestOnly(<Login {...shared} key="staff" mode="staff" onAuthSuccess={setAuthUser} />)} />
				<Route path="/register" element={guestOnly(<Register {...shared} onAuthSuccess={setAuthUser} />)} />
				<Route path="/catalogue" element={
					<Catalogue {...shared} products={products} loading={loading} error={error}
						cartItems={cartItems} addToCart={(prodId) => changeQuantity(prodId, 1)} />
				} />
				<Route path="/cart" element={isStaff ? <Navigate to="/staff/dashboard" replace /> :
					<Cart {...shared} products={products} loading={loading} error={error} cartItems={cartItems}
						onIncrement={(prodId) => changeQuantity(prodId, 1)}
						onDecrement={(prodId) => changeQuantity(prodId, -1)}
						onRemove={cartItemRemove}
						handleSubmitCheckout={handleSubmitCheckout} />
				} />
				<Route path="/my-orders" element={guard('student', <MyOrders {...shared} />)} />
				<Route path="/events" element={guard('student', <Events {...shared} />)} />
				<Route path="/staff/dashboard" element={guard('staff', <StaffDashboard {...shared} />)} />
				<Route path="/staff/order/:orderId" element={guard('staff', <StaffOrder {...shared} />)} />
				<Route path="/staff/stock" element={guard('staff', <StaffStock {...shared} onStockChanged={loadProducts} />)} />
				<Route path="*" element={<NotFound {...shared} />} />
			</Routes>
		</BrowserRouter>
	);
}
