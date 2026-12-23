import { useState } from "react";

export default function LoginForm({ onSubmit, disabled }) {
    
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [error, setError] = useState("");
    
    // check input values before triggering function
    function formSubmit(e) {
        e.preventDefault();

        const trimmedEmail = email.trim().toLowerCase();
        const nustEmailRegex = /^.+@nust\.edu\.pk$/i;

        if (!trimmedEmail || !password) {
            setError("Please enter both your university email and password.");
            return;
        }
        if (!nustEmailRegex.test(trimmedEmail)) {
            setError("Please use a valid @nust.edu.pk email address.");
            return;
        }
        if (password.length < 6) {
            setError("Password must be at least 6 characters.");
            return;
        }

        setError("");
        onSubmit?.({ email: trimmedEmail, password });
    }
    return(
        <>
        <form id="login-form" method="post" onSubmit={formSubmit}>
            {error && <p className="notice notice--error" role="alert">{error}</p>}
            <div className="form-group">
                <label htmlFor="login-email">University Email</label>
                <input type="email" autoComplete="email" id="login-email" name="email" required 
                    pattern=".+@nust\.edu\.pk" placeholder="student@nust.edu.pk" 
                    value={email} onChange={(e) => setEmail(e.target.value)} />
            </div>

            <div className="form-group">
                <label htmlFor="login-password">Password</label>
                <input type="password" autoComplete="current-password" id="login-password" name="password" required
                    minLength="6" placeholder="Enter your password" value={password} 
                    onChange={(e) => setPassword(e.target.value)} />
            </div>

            <button type="submit" id="login-submit-btn" className="btn btn-block" disabled={disabled}>{disabled ? "Signing in..." : "Sign In"}</button>
        </form>
        </>
    );


}