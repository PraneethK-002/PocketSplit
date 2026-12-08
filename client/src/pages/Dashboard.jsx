import { memo, useCallback, useEffect, useMemo, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import api from "../services/api";
import usePageTitle from "../utils/usePageTitle";

const money = (paise) => (Math.abs(paise || 0) / 100).toFixed(2);

const categoryIcons = {
  food: "🍔",
  travel: "✈️",
  accommodation: "🏨",
  entertainment: "🎬",
  shopping: "🛍️",
  education: "📚",
  utilities: "💡",
  other: "🏷️"
};

export default function Dashboard() {
  const { user } = useAuth();
  const location = useLocation();
  const [summary, setSummary] = useState(null);
  const [groups, setGroups] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [successMsg, setSuccessMsg] = useState(location.state?.successMsg || "");

  usePageTitle(
    "Dashboard",
    "View your overall net balance, active expense groups, and category spending on PocketSplit."
  );

  useEffect(() => {
    if (location.state?.successMsg) {
      window.history.replaceState({}, "");
    }
  }, [location.state]);

  useEffect(() => {
    let active = true;
    Promise.all([api.get("/summary/me"), api.get("/groups")])
      .then(([s, g]) => {
        if (!active) return;
        setSummary(s.data);
        setGroups(g.data.groups || []);
      })
      .catch((e) => {
        if (active) setError(e.response?.data?.message || "Could not load dashboard data");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const dismissSuccess = useCallback(() => setSuccessMsg(""), []);

  const recentGroups = useMemo(() => groups.slice(0, 4), [groups]);

  const sortedCategories = useMemo(() => {
    if (!summary?.userCategoryShare) return [];
    const totalSpend = summary.totalShare || 1;
    return Object.entries(summary.userCategoryShare)
      .sort(([, a], [, b]) => b - a)
      .map(([cat, amount]) => ({
        cat,
        amount,
        percent: Math.round((amount / totalSpend) * 100)
      }));
  }, [summary]);

  if (loading) {
    return (
      <main className="page">
        <div className="card text-center p-8">
          <div className="spinner"></div>
          <p className="mt-4 text-muted">Loading your financial summary...</p>
        </div>
      </main>
    );
  }

  const netBalance = summary?.netBalance || 0;
  const isCreditor = netBalance > 0;
  const isDebtor = netBalance < 0;

  return (
    <main className="page">
      {/* Welcome & Net Balance Banner */}
      <section className="dashboard-hero card">
        <div className="hero-content">
          <span className="badge-pill">SMART EXPENSE DASHBOARD</span>
          <h1>Welcome back, {user?.name}!</h1>
          <p className="hero-subtitle">
            Here is your financial status across all active groups and shared expenses.
          </p>

          <div className={`net-balance-card ${isCreditor ? "credit" : isDebtor ? "debt" : "settled"}`}>
            <div className="net-balance-meta">
              <span className="net-balance-label">Overall Net Position</span>
              <div className="net-balance-status">
                {isCreditor && "You are owed in total"}
                {isDebtor && "You owe in total"}
                {!isCreditor && !isDebtor && "All settled up!"}
              </div>
            </div>
            <div className="net-balance-amount">
              {netBalance === 0 ? "₹0.00" : `${isCreditor ? "+" : "-"}₹${money(netBalance)}`}
            </div>
          </div>
        </div>

        <div className="hero-action-buttons">
          <Link className="btn-primary" to="/groups/create">
            + Create Group
          </Link>
          <Link className="btn-secondary" to="/groups">
            View All Groups
          </Link>
        </div>
      </section>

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

      {/* Main Stats Grid */}
      <div className="stats-grid-6">
        <div className="stat-card card">
          <span className="stat-icon">👥</span>
          <span className="stat-title">Active Groups</span>
          <strong className="stat-value">{summary?.groups ?? 0}</strong>
          <small className="stat-help">Groups you belong to</small>
        </div>

        <div className="stat-card card">
          <span className="stat-icon">🧾</span>
          <span className="stat-title">Total Expenses</span>
          <strong className="stat-value">{summary?.expenses ?? 0}</strong>
          <small className="stat-help">Across all your groups</small>
        </div>

        <div className="stat-card card">
          <span className="stat-icon">💳</span>
          <span className="stat-title">You Paid</span>
          <strong className="stat-value text-indigo">
            ₹{money(summary?.totalPaid)}
          </strong>
          <small className="stat-help">Total upfront payments</small>
        </div>

        <div className="stat-card card">
          <span className="stat-icon">🥧</span>
          <span className="stat-title">Your Share</span>
          <strong className="stat-value text-amber">
            ₹{money(summary?.totalShare)}
          </strong>
          <small className="stat-help">Your consumption share</small>
        </div>

        <div className="stat-card card">
          <span className="stat-icon">📤</span>
          <span className="stat-title">Settled Paid</span>
          <strong className="stat-value text-emerald">
            ₹{money(summary?.settlementPaid)}
          </strong>
          <small className="stat-help">Direct transfers sent</small>
        </div>

        <div className="stat-card card">
          <span className="stat-icon">📥</span>
          <span className="stat-title">Settled Received</span>
          <strong className="stat-value text-emerald">
            ₹{money(summary?.settlementReceived)}
          </strong>
          <small className="stat-help">Direct transfers received</small>
        </div>
      </div>

      {/* Category Breakdown & Groups Row */}
      <div className="dashboard-columns">
        {/* Your Groups */}
        <section className="dashboard-section">
          <div className="section-head">
            <div>
              <h2>Your Groups</h2>
              <p className="text-muted">Jump straight into group expenses & settlements</p>
            </div>
            <Link className="link-action" to="/groups">
              All ({groups.length}) →
            </Link>
          </div>

          <div className="groups-card-list">
            {recentGroups.map((g) => (
              <Link className="card group-item-card" key={g._id} to={`/groups/${g._id}`}>
                <div className="group-avatar">
                  {g.name.slice(0, 2).toUpperCase()}
                </div>
                <div className="group-info">
                  <h3>{g.name}</h3>
                  <p className="text-muted">{g.description || "Shared expenses group"}</p>
                </div>
                <span className="badge-count">{g.members.length} members</span>
              </Link>
            ))}

            {!groups.length && (
              <div className="card empty-state">
                <div className="empty-icon">🎒</div>
                <h3>No groups yet</h3>
                <p className="text-muted">Create your first group for roommates or trips.</p>
                <Link className="btn-primary mt-3" to="/groups/create">
                  + Create First Group
                </Link>
              </div>
            )}
          </div>
        </section>

        {/* Category Spending Breakdown */}
        <section className="dashboard-section">
          <div className="section-head">
            <div>
              <h2>Your Category Spending</h2>
              <p className="text-muted">Where your share of expenses goes</p>
            </div>
          </div>

          <div className="card category-breakdown-card">
            {sortedCategories.length > 0 ? (
              <div className="category-list">
                {sortedCategories.map(({ cat, amount, percent }) => (
                  <div className="category-item" key={cat}>
                    <div className="category-head">
                      <span className="category-tag">
                        <span className="cat-icon">{categoryIcons[cat] || "🏷️"}</span>
                        <span className="cat-name">{cat.charAt(0).toUpperCase() + cat.slice(1)}</span>
                      </span>
                      <span className="category-amount">
                        ₹{money(amount)} <small className="text-muted">({percent}%)</small>
                      </span>
                    </div>
                    <div className="progress-bar-bg">
                      <div
                        className="progress-bar-fill"
                        style={{ width: `${Math.min(percent, 100)}%` }}
                      ></div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="empty-state-compact">
                <p className="text-muted">No expense shares recorded yet.</p>
              </div>
            )}
          </div>
        </section>
      </div>

      {/* How PocketSplit Works / Tech Highlights */}
      <section className="mt-8">
        <div className="section-head">
          <div>
            <h2>How PocketSplit Simplifies Debts</h2>
            <p className="text-muted">Intelligent debt simplification built for students and roommates</p>
          </div>
        </div>

        <div className="grid-3">
          <div className="card feature-highlight-card">
            <div className="feature-step-badge">01</div>
            <h3>Separate Participation</h3>
            <p className="text-muted">
              Only people who participated in an activity split the cost. Non-participants pay nothing.
            </p>
          </div>

          <div className="card feature-highlight-card">
            <div className="feature-step-badge">02</div>
            <h3>Integer Paise Arithmetic</h3>
            <p className="text-muted">
              All money is stored as integer paise, eliminating precision errors and distributing remainder paise fairly.
            </p>
          </div>

          <div className="card feature-highlight-card">
            <div className="feature-step-badge">03</div>
            <h3>Greedy Settlement Solver</h3>
            <p className="text-muted">
              Debtors and creditors are matched greedily in O(N log N) time, drastically minimizing payment transactions.
            </p>
          </div>
        </div>
      </section>
    </main>
  );
}
