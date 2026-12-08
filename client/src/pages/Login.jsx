import { useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import usePageTitle from "../utils/usePageTitle";

export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const { user, login } = useAuth();
  const nav = useNavigate();

  usePageTitle(
    "Sign In",
    "Sign in to your PocketSplit account to track shared expenses and simplify group settlements."
  );

  if (user) {
    return <Navigate to="/dashboard" replace />;
  }

  const submit = async (e) => {
    e.preventDefault();
    setError("");

    try {
      setLoading(true);
      await login({ email: email.trim(), password });
      nav("/dashboard", {
        state: { successMsg: "Signed in successfully. Welcome back!" }
      });
    } catch (e) {
      setError(e.response?.data?.message || "Invalid credentials. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="auth-page">
      <div className="card auth-card">
        <div className="auth-brand-head">
          <div className="nav-logo-badge large">₹</div>
          <h1>Welcome to PocketSplit</h1>
          <p className="text-muted">Sign in to manage your group expenses</p>
        </div>

        {error && <div className="alert-box error">{error}</div>}

        <form onSubmit={submit} className="form-modern">
          <div className="form-group">
            <label htmlFor="login-email">Email Address</label>
            <input
              id="login-email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              autoFocus
            />
          </div>

          <div className="form-group">
            <label htmlFor="login-password">Password</label>
            <input
              id="login-password"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>

          <button className="btn-primary btn-full mt-2" type="submit" disabled={loading}>
            {loading ? "Signing In..." : "Sign In"}
          </button>
        </form>

        <div className="auth-card-footer">
          <p className="text-muted text-sm">
            Don&apos;t have an account?{" "}
            <Link className="link-action" to="/register">
              Create an account
            </Link>
          </p>
        </div>
      </div>
    </main>
  );
}
