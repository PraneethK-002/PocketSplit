import { Link, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function Navbar() {
  const { user, logout } = useAuth();
  const location = useLocation();

  const isActive = (path) => location.pathname === path;

  return (
    <header className="navbar">
      <div className="nav-container">
        <Link className="nav-brand" to="/">
          <div className="nav-logo-badge">₹</div>
          <span className="nav-brand-name">Pocket<span className="brand-accent">Split</span></span>
        </Link>

        <nav className="nav-links">
          {user ? (
            <>
              <Link 
                to="/dashboard" 
                className={`nav-link ${isActive("/dashboard") ? "active" : ""}`}
              >
                Dashboard
              </Link>
              <Link 
                to="/groups" 
                className={`nav-link ${isActive("/groups") ? "active" : ""}`}
              >
                Groups
              </Link>
              <Link to="/groups/create" className="nav-btn-action">
                + Create Group
              </Link>
              <div className="nav-user-profile">
                <div className="nav-avatar" title={user.name}>
                  {user.name ? user.name.slice(0, 1).toUpperCase() : "U"}
                </div>
                <span className="nav-username">{user.name?.split(" ")[0]}</span>
                <button className="nav-logout-btn" onClick={logout} title="Sign Out">
                  Logout
                </button>
              </div>
            </>
          ) : (
            <div className="nav-auth-buttons">
              <Link to="/login" className="nav-link">Sign In</Link>
              <Link to="/register" className="nav-btn-action">Get Started</Link>
            </div>
          )}
        </nav>
      </div>
    </header>
  );
}
