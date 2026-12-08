import { Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function ProtectedRoute({ children }) {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <main className="page">
        <div className="card text-center p-8">
          <div className="spinner"></div>
          <p className="mt-4 text-muted">Checking your session...</p>
        </div>
      </main>
    );
  }

  return user ? children : <Navigate to="/login" replace />;
}
