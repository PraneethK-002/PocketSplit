import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import api from "../services/api";

export default function CreateGroup() {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const nav = useNavigate();

  const submit = async (e) => {
    e.preventDefault();
    setError("");

    if (!name.trim()) {
      setError("Please provide a group name");
      return;
    }

    try {
      setLoading(true);
      const r = await api.post("/groups", {
        name: name.trim(),
        description: description.trim()
      });
      nav(`/groups/${r.data.group._id}`);
    } catch (e) {
      setError(e.response?.data?.message || "Failed to create group");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="page page-narrow">
      <div className="form-header">
        <Link className="link-back" to="/groups">
          ← Back to Groups
        </Link>
        <h1>Create a New Group</h1>
        <p className="text-muted">
          Set up a shared space for your flatmates, trip buddies, or event team.
        </p>
      </div>

      <form className="card form-modern" onSubmit={submit}>
        {error && <div className="alert-box error">{error}</div>}

        <div className="form-group">
          <label htmlFor="group-name">Group Name</label>
          <input
            id="group-name"
            type="text"
            placeholder="e.g. Flat 302, Goa Trip 2026, Project Hackathon"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />
        </div>

        <div className="form-group">
          <label htmlFor="group-desc">Description (Optional)</label>
          <textarea
            id="group-desc"
            placeholder="What is this group for? Add a short note..."
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={3}
          />
        </div>

        <div className="form-submit-row">
          <Link className="btn-secondary" to="/groups">
            Cancel
          </Link>
          <button className="btn-primary" type="submit" disabled={loading}>
            {loading ? "Creating Group..." : "Create Group"}
          </button>
        </div>
      </form>
    </main>
  );
}
