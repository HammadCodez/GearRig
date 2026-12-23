import { Link } from 'react-router-dom';
import LoginForm from './LoginForm.jsx';

export default function LoginWrapper({ mode = 'user', error, onSubmit, disabled }) {
  const isStaffPortal = mode === 'staff';

  return (
    <>
    <main id="login-wrapper">
    <section id="login-card">
        <h1>{isStaffPortal ? 'Staff Login' : 'Borrower Login'}</h1>
        <p>
            {isStaffPortal
            ? 'Sign in with a registered staff account to manage orders'
            : 'Sign in with registered NUST account to proceed'}
        </p>

        {error && <p className="notice notice--error" role="alert">{error}</p>}
        <LoginForm onSubmit={onSubmit} disabled={disabled} />

        {isStaffPortal
            ? <p className="card-link">Borrowing equipment? <Link to="/login">Student sign in</Link></p>
            : <p className="card-link">New here? <Link to="/register">Create an account</Link><br />
                Depot staff? <Link to="/staff/login">Staff sign in</Link></p>}
    </section>
    </main>
    </>
  );
}