import LoginForm from './LoginForm.jsx';

export default function LoginWrapper({ mode = 'user', onSubmit, disabled }) {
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

        <LoginForm onSubmit={onSubmit} disabled={disabled} />

        <div id="login-message" role="status" aria-live="polite" hidden></div>
    </section>
    </main>
    </>
  );
}