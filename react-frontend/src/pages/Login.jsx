import { useState } from 'react';

import Title from '../components/Title.jsx';
import Navbar from '../components/Navbar.jsx';
import LoginWrapper from '../components/LoginWrapper.jsx';
import FooterGrid from '../components/FooterGrid.jsx';

import { submitLogin } from '../services/authApi.js';

export default function Login({ mode = 'user', onAuthSuccess, ...shared }) {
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

			// App redirects away from this page as soon as it knows the user
			onAuthSuccess(data.user);
		} catch (err) {
			setAuthError(err.message || 'Network error. Please try again.');
		} finally {
			setLoading(false);
		}
  	}

  return (
		<>
		<Title title={mode === 'staff' ? 'Staff Login' : 'Login'} />
		<Navbar {...shared} />
		<LoginWrapper mode={mode} error={authError} onSubmit={handleSubmit} disabled={loading} />
		<FooterGrid hasLocation={false} />
		</>
  );
}