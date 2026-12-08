import { memo, useCallback, useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

function Navbar() {
  const { user, logout } = useAuth();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);

  const isActive = (path) => location.pathname === path;

  useEffect(() => {
    setMenuOpen((open) => (open ? false : open));
  }, [location.pathname]);

  useEffect(() => {
    if (!menuOpen) return;
    const onKeyDown = (e) => {
      if (e.key === "Escape") setMenuOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [menuOpen]);

  const handleLogout = useCallback(() => {
    setMenuOpen(false);
    logout();
  }, [logout]);

  const toggleMenu = useCallback(() => {
    setMenuOpen((prev) => !prev);
  }, []);

  return (
    <header className="navbar">
      <div className="nav-container">
        <Link className="nav-brand" to={user ? "/dashboard" : "/login"}>
          <div className="nav-logo-badge">₹</div>
          <span className="nav-brand-name">
            Pocket<span className="brand-accent">Split</span>
          </span>
        </Link>

        {/* Desktop navigation */}
        <nav className="nav-links" aria-label="Primary navigation">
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
                <button
                  type="button"
                  className="nav-logout-btn"
                  onClick={handleLogout}
                  title="Sign Out"
                >
                  Logout
                </button>
              </div>
            </>
          ) : (
            <div className="nav-auth-buttons">
              <Link
                to="/login"
                className={`nav-link ${isActive("/login") ? "active" : ""}`}
              >
                Sign In
              </Link>
              <Link to="/register" className="nav-btn-action">
                Get Started
              </Link>
            </div>
          )}
        </nav>

        {/* Mobile menu toggle */}
        <button
          type="button"
          className="nav-mobile-toggle"
          aria-expanded={menuOpen}
          aria-controls="mobile-nav-menu"
          aria-label={menuOpen ? "Close navigation menu" : "Open navigation menu"}
          onClick={toggleMenu}
        >
          {menuOpen ? (
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
              <path d="M18 6L6 18M6 6l12 12" />
            </svg>
          ) : (
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
              <path d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          )}
        </button>
      </div>

      {/* Mobile navigation drawer */}
      {menuOpen && (
        <nav id="mobile-nav-menu" className="mobile-menu" aria-label="Mobile navigation">
          {user ? (
            <>
              <div className="mobile-menu-user">
                <div className="nav-avatar">
                  {user.name ? user.name.slice(0, 1).toUpperCase() : "U"}
                </div>
                <div className="mobile-user-meta">
                  <strong>{user.name}</strong>
                  <small className="text-muted">{user.email}</small>
                </div>
              </div>
              <Link
                to="/dashboard"
                className={`mobile-nav-link ${isActive("/dashboard") ? "active" : ""}`}
              >
                Dashboard
              </Link>
              <Link
                to="/groups"
                className={`mobile-nav-link ${isActive("/groups") ? "active" : ""}`}
              >
                Groups
              </Link>
              <Link
                to="/groups/create"
                className={`mobile-nav-link primary ${isActive("/groups/create") ? "active" : ""}`}
              >
                + Create Group
              </Link>
              <button
                type="button"
                className="mobile-logout-btn"
                onClick={handleLogout}
              >
                Logout
              </button>
            </>
          ) : (
            <>
              <Link
                to="/login"
                className={`mobile-nav-link ${isActive("/login") ? "active" : ""}`}
              >
                Sign In
              </Link>
              <Link
                to="/register"
                className={`mobile-nav-link primary ${isActive("/register") ? "active" : ""}`}
              >
                Get Started
              </Link>
            </>
          )}
        </nav>
      )}
    </header>
  );
}

export default memo(Navbar);
