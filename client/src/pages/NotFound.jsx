import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import usePageTitle from "../utils/usePageTitle";

export default function NotFound() {
  const { user } = useAuth();
  usePageTitle("Page Not Found", "The page you requested could not be found on PocketSplit.");

  return (
    <main className="page page-narrow">
      <div className="card not-found-card">
        <span className="badge-pill">404 ERROR</span>
        <h1>Page Not Found</h1>
        <p className="text-muted">
          The link you followed may be broken or the page may have moved.
        </p>
        <div className="not-found-actions">
          <Link className="btn-primary" to={user ? "/dashboard" : "/login"}>
            {user ? "Go to Dashboard" : "Go to Sign In"}
          </Link>
          {user && (
            <Link className="btn-secondary" to="/groups">
              View Groups
            </Link>
          )}
        </div>
      </div>
    </main>
  );
}
