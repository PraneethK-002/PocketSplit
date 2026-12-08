import { memo } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

const CURRENT_YEAR = new Date().getFullYear();

function Footer() {
  const { user } = useAuth();
  const isAuthenticated = Boolean(user);

  return (
    <footer className="site-footer">
      <div className="footer-container">
        <div className="footer-brand">
          <Link className="footer-brand-link" to={isAuthenticated ? "/dashboard" : "/login"}>
            <span className="nav-logo-badge sm">₹</span>
            <span>PocketSplit</span>
          </Link>
          <p className="footer-tagline">
            Accurate integer-paise expense splitting and debt simplification.
          </p>
        </div>

        <nav className="footer-links" aria-label="Footer navigation">
          {isAuthenticated ? (
            <>
              <Link to="/dashboard">Dashboard</Link>
              <Link to="/groups">Groups</Link>
              <Link to="/groups/create">Create Group</Link>
            </>
          ) : (
            <>
              <Link to="/login">Sign In</Link>
              <Link to="/register">Create Account</Link>
            </>
          )}
        </nav>

        <div className="footer-meta">
          <span>© {CURRENT_YEAR} PocketSplit</span>
        </div>
      </div>
    </footer>
  );
}

export default memo(Footer);
