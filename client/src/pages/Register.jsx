import { useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import usePageTitle from "../utils/usePageTitle";

export default function Register() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const { user, register } = useAuth();
  const nav = useNavigate();

  usePageTitle(
    "Create Account",
    "Create a PocketSplit account to split group bills and minimize settlement payments."
  );

  if (user) {
    return <Navigate to="/dashboard" replace />;
  }

  const submit = async (e) => {
    e.preventDefault();
    setError("");

    if (!name.trim()) {
      setError("Please enter your name");
      return;
    }
    if (password.length < 6) {
      setError("Password must be at least 6 characters");
      return;
    }

    try {
      setLoading(true);
      await register({
        name: name.trim(),
        email: email.trim().toLowerCase(),
        password
      });
      nav("/dashboard", {
        state: { successMsg: "Account created successfully! Welcome to PocketSplit." }
      });
    } catch (e) {
      setError(e.response?.data?.message || "Registration failed. Try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="auth-page">
      <div className="card auth-card">
        <div className="auth-brand-head">
          <div className="nav-logo-badge large">₹</div>
          <h1>Join PocketSplit</h1>
          <p className="text-muted">Smart expense sharing for students &amp; roommates</p>
        </div>

        {error && <div className="alert-box error">{error}</div>}

        <form onSubmit={submit} className="form-modern">
          <div className="form-group">
            <label htmlFor="reg-name">Full Name</label>
            <input
              id="reg-name"
              type="text"
              autoComplete="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              autoFocus
            />
          </div>

          <div className="form-group">
            <label htmlFor="reg-email">Email Address</label>
            <input
              id="reg-email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="reg-password">Password (6+ characters)</label>
            <input
              id="reg-password"
              type="password"
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              minLength={6}
            />
          </div>

          <button className="btn-primary btn-full mt-2" type="submit" disabled={loading}>
            {loading ? "Creating Account..." : "Create Account"}
          </button>
        </form>

        <div className="auth-card-footer">
          <p className="text-muted text-sm">
            Already registered?{" "}
            <Link className="link-action" to="/login">
              Sign In
            </Link>
          </p>
        </div>
      </div>
    </main>
  );
}
