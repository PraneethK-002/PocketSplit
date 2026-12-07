import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../services/api";

export default function Groups() {
  const [groups, setGroups] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    api
      .get("/groups")
      .then((r) => setGroups(r.data.groups || []))
      .catch((e) => setError(e.response?.data?.message || "Failed to load groups"))
      .finally(() => setLoading(false));
  }, []);

  return (
    <main className="page">
      <div className="page-title-row">
        <div>
          <h1>My Expense Groups</h1>
          <p className="text-muted">
            Manage your shared expenses, track who owes whom, and settle debts.
          </p>
        </div>
        <Link className="btn-primary" to="/groups/create">
          + Create New Group
        </Link>
      </div>

      {error && <div className="alert-box error">{error}</div>}

      {loading ? (
        <div className="card text-center p-8">
          <div className="spinner"></div>
          <p className="mt-4 text-muted">Loading your groups...</p>
        </div>
      ) : (
        <div className="grid-3">
          {groups.map((g) => (
            <Link className="card group-card-rich" key={g._id} to={`/groups/${g._id}`}>
              <div className="group-card-top">
                <div className="group-avatar-rich">
                  {g.name.slice(0, 2).toUpperCase()}
                </div>
                <span className="badge-pill">{g.members.length} member{g.members.length !== 1 ? "s" : ""}</span>
              </div>

              <div className="group-card-body">
                <h3>{g.name}</h3>
                <p className="text-muted text-sm">
                  {g.description || "Shared expense group"}
                </p>
              </div>

              <div className="group-card-footer">
                <span className="view-group-link">Open Group →</span>
                <small className="text-muted">
                  Created {new Date(g.createdAt).toLocaleDateString()}
                </small>
              </div>
            </Link>
          ))}

          {!groups.length && !error && (
            <div className="card empty-state span-full">
              <div className="empty-icon">🎒</div>
              <h3>No groups found</h3>
              <p className="text-muted">
                Create a group for your apartment, trip, or campus project to start splitting costs!
              </p>
              <Link className="btn-primary mt-4" to="/groups/create">
                + Create First Group
              </Link>
            </div>
          )}
        </div>
      )}
    </main>
  );
}
