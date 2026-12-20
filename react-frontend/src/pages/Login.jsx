import { useState } from 'react';
import { useNavigate } from 'react-router-dom';

import Title from '../components/Title.jsx';
import Navbar from '../components/Navbar.jsx';
import LoginWrapper from '../components/LoginWrapper.jsx';
import FooterGrid from '../components/FooterGrid.jsx';

import { submitLogin } from '../services/authApi.js';

export default function Login({ isStaff, mode = 'user', onAuthSuccess }) {
  	const navigate = useNavigate();
	const [loading, setLoading] = useState(false);
	const [authError, setAuthError] = useState('');

	async function handleSubmit({ email, password }) {
		setLoading(true);
    	setAuthError('');

		try {
			const { ok, data } = await submitLogin(email, password, mode);
			if (!ok || !data?.user) {
				setAuthError(data?.error || 'Login failed. Please try again.');
				return;
			}

			onAuthSuccess?.(data.user);

			const destination = data.redirectTo || (data.user.isStaff ? '/staff/dashboard' : '/cart');
			navigate(destination, { replace: true });
		} catch (err) {
			setAuthError(err.message || 'Network error. Please try again.');
		} finally {
			setLoading(false);
		}
  	}

  return (
		<>
		<Title title={mode === 'staff' ? 'Staff Login' : 'Login'} />
		<Navbar isStaff={isStaff} />
		{authError && <p className="status-msg error-msg">{authError}</p>}
		<LoginWrapper mode={mode} onSubmit={handleSubmit} disabled={loading} />
		<FooterGrid hasLocation={false} />
		</>
  );
}