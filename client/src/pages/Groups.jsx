import { memo, useCallback, useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import api from "../services/api";
import usePageTitle from "../utils/usePageTitle";

const GroupCard = memo(function GroupCard({ group }) {
  const createdLabel = new Date(group.createdAt).toLocaleDateString();
  return (
    <Link className="card group-card-rich" to={`/groups/${group._id}`}>
      <div className="group-card-top">
        <div className="group-avatar-rich">{group.name.slice(0, 2).toUpperCase()}</div>
        <span className="badge-pill">
          {group.members.length} member{group.members.length !== 1 ? "s" : ""}
        </span>
      </div>

      <div className="group-card-body">
        <h3>{group.name}</h3>
        <p className="text-muted text-sm">{group.description || "Shared expense group"}</p>
      </div>

      <div className="group-card-footer">
        <span className="view-group-link">Open Group →</span>
        <small className="text-muted">Created {createdLabel}</small>
      </div>
    </Link>
  );
});

export default function Groups() {
  const location = useLocation();
  const [groups, setGroups] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [successMsg, setSuccessMsg] = useState(location.state?.successMsg || "");

  usePageTitle(
    "My Groups",
    "Browse and manage all your shared expense groups in PocketSplit."
  );

  useEffect(() => {
    if (location.state?.successMsg) {
      window.history.replaceState({}, "");
    }
  }, [location.state]);

  useEffect(() => {
    let active = true;
    api
      .get("/groups")
      .then((r) => {
        if (active) setGroups(r.data.groups || []);
      })
      .catch((e) => {
        if (active) setError(e.response?.data?.message || "Failed to load groups");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const dismissSuccess = useCallback(() => setSuccessMsg(""), []);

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

      {successMsg && (
        <div className="alert-box success alert-dismissible">
          <span>{successMsg}</span>
          <button
            type="button"
            className="alert-close"
            onClick={dismissSuccess}
            aria-label="Dismiss message"
          >
            ✕
          </button>
        </div>
      )}
      {error && <div className="alert-box error">{error}</div>}

      {loading ? (
        <div className="card text-center p-8">
          <div className="spinner"></div>
          <p className="mt-4 text-muted">Loading your groups...</p>
        </div>
      ) : (
        <div className="grid-3">
          {groups.map((g) => (
            <GroupCard key={g._id} group={g} />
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
