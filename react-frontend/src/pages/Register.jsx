import { useState } from 'react';
import { Link } from 'react-router-dom';
import Title from '../components/Title.jsx';
import Navbar from '../components/Navbar.jsx';
import FooterGrid from '../components/FooterGrid.jsx';
import { registerUser } from '../services/authApi.js';

export default function Register({ onAuthSuccess, ...shared }) {
	const [form, setForm] = useState({ name: '', email: '', password: '', confirm: '' });
	const [error, setError] = useState('');
	const [saving, setSaving] = useState(false);

	const update = (e) => setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));

	async function handleSubmit(e) {
		e.preventDefault();
		if (form.password !== form.confirm) {
			setError('The two passwords do not match.');
			return;
		}
		setSaving(true);
		setError('');
		const { ok, data } = await registerUser(form);
		setSaving(false);
		// App redirects away from this page as soon as it knows the user
		if (ok) onAuthSuccess(data.user);
		else setError(data.error);
	}

	return (
		<>
			<Title title="GearRig - Register" />
			<Navbar {...shared} />
			<main id="login-wrapper">
				<section id="login-card">
					<h1>Create Account</h1>
					<p>For NUST students who want to borrow event equipment</p>
					{error && <p className="notice notice--error" role="alert">{error}</p>}
					<form id="login-form" onSubmit={handleSubmit}>
						<div className="form-group">
							<label htmlFor="reg-name">Full name</label>
							<input id="reg-name" name="name" required minLength={2} maxLength={80} autoComplete="name"
								value={form.name} onChange={update} />
						</div>
						<div className="form-group">
							<label htmlFor="reg-email">University email</label>
							<input id="reg-email" name="email" type="email" required autoComplete="email"
								pattern=".+@nust\.edu\.pk" title="An address ending in @nust.edu.pk"
								placeholder="student@nust.edu.pk" value={form.email} onChange={update} />
						</div>
						<div className="form-group">
							<label htmlFor="reg-password">Password (8 characters or more)</label>
							<input id="reg-password" name="password" type="password" required minLength={8} maxLength={72}
								autoComplete="new-password" value={form.password} onChange={update} />
						</div>
						<div className="form-group">
							<label htmlFor="reg-confirm">Repeat password</label>
							<input id="reg-confirm" name="confirm" type="password" required
								autoComplete="new-password" value={form.confirm} onChange={update} />
						</div>
						<button type="submit" className="btn btn-block" disabled={saving}>
							{saving ? 'Creating account...' : 'Create account'}
						</button>
					</form>
					<p className="card-link">Already registered? <Link to="/login">Sign in</Link></p>
				</section>
			</main>
			<FooterGrid hasLocation={false} />
		</>
	);
}
