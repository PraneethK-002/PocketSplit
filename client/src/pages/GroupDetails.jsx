import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import api from "../services/api";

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

export default function GroupDetails() {
  const { id } = useParams();
  const { user: currentUser } = useAuth();

  const [group, setGroup] = useState(null);
  const [expenses, setExpenses] = useState([]);
  const [balances, setBalances] = useState([]);
  const [suggested, setSuggested] = useState([]);
  const [history, setHistory] = useState([]);
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [successMsg, setSuccessMsg] = useState("");
  const [busy, setBusy] = useState("");

  // Modal / Form state for custom settlement
  const [showSettleModal, setShowSettleModal] = useState(false);
  const [settleFrom, setSettleFrom] = useState("");
  const [settleTo, setSettleTo] = useState("");
  const [settleAmount, setSettleAmount] = useState("");
  const [settleNote, setSettleNote] = useState("");

  // Active expanded expense for viewing participant breakdown
  const [expandedExpense, setExpandedExpense] = useState(null);

  const loadData = async () => {
    try {
      const [g, e, b, s] = await Promise.all([
        api.get(`/groups/${id}`),
        api.get(`/expenses/group/${id}`),
        api.get(`/balances/group/${id}`),
        api.get(`/settlements/group/${id}`)
      ]);
      setGroup(g.data.group);
      setExpenses(e.data.expenses || []);
      setBalances(b.data.memberBalances || []);
      setSuggested(b.data.settlements || []);
      setHistory(s.data.settlements || []);
    } catch (e) {
      setError(e.response?.data?.message || "Failed to load group details");
    }
  };

  useEffect(() => {
    loadData();
  }, [id]);

  const totalSpent = useMemo(
    () => expenses.reduce((sum, e) => sum + e.amount, 0),
    [expenses]
  );

  const currentUserId = currentUser?.id || currentUser?._id;
  const isAdmin = useMemo(() => {
    if (!group || !currentUserId) return false;
    return group.members.some(
      (m) => m.user._id.toString() === currentUserId.toString() && m.role === "admin"
    );
  }, [group, currentUserId]);

  const addMember = async (e) => {
    e.preventDefault();
    setError("");
    setSuccessMsg("");
    if (!email.trim()) return;

    try {
      await api.post(`/groups/${id}/members`, { email: email.trim() });
      setEmail("");
      setSuccessMsg("Member added successfully!");
      loadData();
    } catch (e) {
      setError(e.response?.data?.message || "Could not add member");
    }
  };

  const removeMember = async (userId, memberName) => {
    if (!window.confirm(`Are you sure you want to remove ${memberName} from this group?`)) {
      return;
    }
    setError("");
    setSuccessMsg("");

    try {
      await api.delete(`/groups/${id}/members/${userId}`);
      setSuccessMsg(`${memberName} removed.`);
      loadData();
    } catch (e) {
      setError(e.response?.data?.message || "Could not remove member");
    }
  };

  const openQuickSettle = (s) => {
    setSettleFrom(s.from.user);
    setSettleTo(s.to.user);
    setSettleAmount((s.amount / 100).toFixed(2));
    setSettleNote("Settlement payment");
    setShowSettleModal(true);
  };

  const openNewSettle = () => {
    if (!group || !group.members.length) return;
    setSettleFrom(group.members[0].user._id);
    setSettleTo(group.members[1]?.user._id || group.members[0].user._id);
    setSettleAmount("");
    setSettleNote("");
    setShowSettleModal(true);
  };

  const handleRecordSettlement = async (e) => {
    e.preventDefault();
    setError("");
    setSuccessMsg("");

    const paise = Math.round(Number(settleAmount) * 100);
    if (!paise || paise <= 0) {
      setError("Please enter a valid positive settlement amount");
      return;
    }
    if (settleFrom === settleTo) {
      setError("Payer and recipient cannot be the same person");
      return;
    }

    try {
      setBusy("recording-settle");
      await api.post(`/settlements/group/${id}`, {
        from: settleFrom,
        to: settleTo,
        amount: paise,
        note: settleNote
      });
      setShowSettleModal(false);
      setSuccessMsg("Settlement payment recorded successfully!");
      await loadData();
    } catch (e) {
      setError(e.response?.data?.message || "Could not record settlement");
    } finally {
      setBusy("");
    }
  };

  const handleDeleteExpense = async (expenseId, description) => {
    if (!window.confirm(`Are you sure you want to delete the expense "${description}"? Balances will be recalculated.`)) {
      return;
    }
    setError("");
    setSuccessMsg("");

    try {
      await api.delete(`/expenses/${expenseId}`);
      setSuccessMsg("Expense deleted successfully.");
      await loadData();
    } catch (e) {
      setError(e.response?.data?.message || "Failed to delete expense");
    }
  };

  const handleDeleteSettlement = async (settlementId) => {
    if (!window.confirm("Are you sure you want to undo/delete this settlement record? Balances will adjust accordingly.")) {
      return;
    }
    setError("");
    setSuccessMsg("");

    try {
      await api.delete(`/settlements/${settlementId}`);
      setSuccessMsg("Settlement record removed.");
      await loadData();
    } catch (e) {
      setError(e.response?.data?.message || "Failed to delete settlement");
    }
  };

  const toggleExpenseExpand = (expenseId) => {
    setExpandedExpense((prev) => (prev === expenseId ? null : expenseId));
  };

  if (!group) {
    return (
      <main className="page">
        <div className="card text-center p-8">
          <div className="spinner"></div>
          <p className="mt-4 text-muted">{error || "Loading group details..."}</p>
        </div>
      </main>
    );
  }

  return (
    <main className="page">
      {/* Group Header */}
      <div className="group-header card">
        <div className="group-header-info">
          <div className="group-title-row">
            <span className="badge-pill">GROUP</span>
            <h1>{group.name}</h1>
          </div>
          <p className="group-description">{group.description || "Shared expense group"}</p>
        </div>

        <div className="group-header-actions">
          <Link className="btn-secondary" to="/groups">
            ← Groups
          </Link>
          <button className="btn-secondary" onClick={openNewSettle}>
            💳 Settle Up
          </button>
          <Link className="btn-primary" to={`/groups/${id}/expenses/add`}>
            + Add Expense
          </Link>
        </div>
      </div>

      {error && <div className="alert-box error">{error}</div>}
      {successMsg && <div className="alert-box success">{successMsg}</div>}

      {/* Stats Summary */}
      <div className="stats-grid">
        <div className="stat card">
          <span>Total Group Spend</span>
          <strong className="text-indigo">₹{money(totalSpent)}</strong>
          <small>Across {expenses.length} expenses</small>
        </div>
        <div className="stat card">
          <span>Members</span>
          <strong>{group.members.length}</strong>
          <small>Active participants</small>
        </div>
        <div className="stat card">
          <span>Expenses</span>
          <strong>{expenses.length}</strong>
          <small>Recorded items</small>
        </div>
        <div className="stat card">
          <span>Pending Settlements</span>
          <strong className={suggested.length ? "text-amber" : "text-emerald"}>
            {suggested.length}
          </strong>
          <small>{suggested.length ? "Suggested payments" : "All settled up"}</small>
        </div>
      </div>

      {/* Suggested Settlements Section */}
      <section className="mt-8">
        <div className="section-head">
          <div>
            <h2>Suggested Settlements</h2>
            <p className="text-muted">
              Greedy debt simplification matches debtors with creditors to minimize transactions.
            </p>
          </div>
          <button className="btn-secondary btn-sm" onClick={openNewSettle}>
            + Custom Payment
          </button>
        </div>

        {suggested.length > 0 ? (
          <div className="stack">
            {suggested.map((s, idx) => (
              <div className="card settlement-row" key={idx}>
                <div className="settlement-parties">
                  <span className="party-payer">
                    <strong>{s.from.name}</strong>
                    {s.from.user === currentUserId && <span className="tag-you">You</span>}
                  </span>
                  <span className="settle-arrow">
                    pays <strong className="text-indigo">₹{money(s.amount)}</strong> to
                  </span>
                  <span className="party-payee">
                    <strong>{s.to.name}</strong>
                    {s.to.user === currentUserId && <span className="tag-you">You</span>}
                  </span>
                </div>
                <button
                  className="btn-primary btn-sm"
                  onClick={() => openQuickSettle(s)}
                >
                  Mark Paid
                </button>
              </div>
            ))}
          </div>
        ) : (
          <div className="card success-banner">
            <div className="success-icon">🎉</div>
            <div>
              <h3>Everyone is settled up!</h3>
              <p className="text-muted">There are no outstanding debts in this group right now.</p>
            </div>
          </div>
        )}
      </section>

      {/* Overall Balances Grid */}
      <section className="mt-8">
        <div className="section-head">
          <div>
            <h2>Overall Net Balances</h2>
            <p className="text-muted">
              Total amount paid upfront minus individual share, adjusted for recorded settlements.
            </p>
          </div>
        </div>

        <div className="grid-3">
          {balances.map((b) => {
            const isUser = b.user.toString() === currentUserId?.toString();
            const gets = b.balance > 0;
            const owes = b.balance < 0;

            return (
              <div className={`card balance-item-card ${isUser ? "highlight-user" : ""}`} key={b.user}>
                <div className="balance-item-header">
                  <div className="member-avatar">{b.name.slice(0, 1).toUpperCase()}</div>
                  <div className="member-details">
                    <span className="member-name">
                      {b.name} {isUser && <span className="tag-you">You</span>}
                    </span>
                    <small className="text-muted">{b.email}</small>
                  </div>
                </div>

                <div className="balance-item-footer">
                  <span className={`status-pill ${gets ? "status-gets" : owes ? "status-owes" : "status-settled"}`}>
                    {gets && "Should Receive"}
                    {owes && "Needs to Pay"}
                    {!gets && !owes && "Settled"}
                  </span>
                  <strong className={`balance-value ${gets ? "text-emerald" : owes ? "text-rose" : "text-muted"}`}>
                    {b.balance === 0 ? "₹0.00" : `${gets ? "+" : "-"}₹${money(b.balance)}`}
                  </strong>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Expense History Section with Participant Split Breakdown */}
      <section className="mt-8">
        <div className="section-head">
          <div>
            <h2>Expense History</h2>
            <p className="text-muted">
              Every expense records the payer, participants, and specific individual shares.
            </p>
          </div>
          <Link className="btn-primary btn-sm" to={`/groups/${id}/expenses/add`}>
            + Add Expense
          </Link>
        </div>

        <div className="stack">
          {expenses.map((e) => {
            const isExpanded = expandedExpense === e._id;
            const canDelete =
              e.paidBy._id.toString() === currentUserId?.toString() || isAdmin;

            return (
              <div className="card expense-card" key={e._id}>
                <div className="expense-main-row" onClick={() => toggleExpenseExpand(e._id)}>
                  <div className="expense-icon-block">
                    <span className="cat-icon-lg">{categoryIcons[e.category] || "🏷️"}</span>
                  </div>

                  <div className="expense-details">
                    <div className="expense-title-row">
                      <h3>{e.description}</h3>
                      <span className="expense-category-badge">{e.category}</span>
                      <span className="expense-split-badge">{e.splitType}</span>
                    </div>

                    <div className="expense-subtext">
                      <span>Paid by <strong>{e.paidBy.name}</strong></span>
                      <span>·</span>
                      <span>{new Date(e.createdAt).toLocaleDateString()}</span>
                      <span>·</span>
                      <span>{e.participants.length} participant{e.participants.length !== 1 ? "s" : ""}</span>
                    </div>
                  </div>

                  <div className="expense-amount-actions">
                    <strong className="expense-total-amount">₹{money(e.amount)}</strong>
                    <div className="expense-action-buttons" onClick={(ev) => ev.stopPropagation()}>
                      <button
                        className="btn-text-action"
                        onClick={() => toggleExpenseExpand(e._id)}
                        title="View split breakdown"
                      >
                        {isExpanded ? "Hide Breakdown ▲" : "View Breakdown ▼"}
                      </button>
                      {canDelete && (
                        <button
                          className="btn-icon-danger"
                          onClick={() => handleDeleteExpense(e._id, e.description)}
                          title="Delete expense"
                        >
                          🗑️
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                {/* Participant-wise Split Breakdown Dropdown */}
                {isExpanded && (
                  <div className="expense-split-breakdown">
                    <div className="breakdown-title">
                      <span>Participant Breakdown ({e.splitType} split)</span>
                    </div>
                    <div className="breakdown-grid">
                      {e.splits.map((s, sIdx) => {
                        const isPartUser = s.user._id.toString() === currentUserId?.toString();
                        return (
                          <div className="breakdown-item" key={sIdx}>
                            <div className="breakdown-user">
                              <span className="avatar-sm">{s.user.name.slice(0, 1)}</span>
                              <span>{s.user.name} {isPartUser && <span className="tag-you">You</span>}</span>
                            </div>
                            <div className="breakdown-value">
                              {s.percentage !== null && s.percentage !== undefined && (
                                <small className="text-muted mr-2">({s.percentage}%)</small>
                              )}
                              <strong>₹{money(s.amount)}</strong>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            );
          })}

          {!expenses.length && (
            <div className="card empty-state">
              <div className="empty-icon">🧾</div>
              <h3>No expenses recorded yet</h3>
              <p className="text-muted">Add your first expense to begin tracking splits and balances.</p>
              <Link className="btn-primary mt-3" to={`/groups/${id}/expenses/add`}>
                + Add First Expense
              </Link>
            </div>
          )}
        </div>
      </section>

      {/* Settlement History Section */}
      <section className="mt-8">
        <div className="section-head">
          <div>
            <h2>Settlement History</h2>
            <p className="text-muted">Audit log of direct payments transferred between members.</p>
          </div>
        </div>

        {history.length > 0 ? (
          <div className="stack">
            {history.map((s) => {
              const canDeleteSettle =
                s.from._id.toString() === currentUserId?.toString() ||
                s.to._id.toString() === currentUserId?.toString() ||
                isAdmin;

              return (
                <div className="card history-item-card" key={s._id}>
                  <div className="history-info">
                    <span className="history-badge">Paid</span>
                    <span>
                      <strong>{s.from.name}</strong> transferred to <strong>{s.to.name}</strong>
                    </span>
                    {s.note && <small className="history-note">"{s.note}"</small>}
                  </div>

                  <div className="history-right">
                    <strong className="text-emerald">₹{money(s.amount)}</strong>
                    <small className="text-muted">{new Date(s.createdAt).toLocaleDateString()}</small>
                    {canDeleteSettle && (
                      <button
                        className="btn-icon-danger ml-2"
                        onClick={() => handleDeleteSettlement(s._id)}
                        title="Delete settlement record"
                      >
                        ✕
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="card empty-state-compact">
            <p className="text-muted">No settlement payments recorded yet.</p>
          </div>
        )}
      </section>

      {/* Members & Admin Management Section */}
      <section className="mt-8">
        <div className="section-head">
          <div>
            <h2>Group Members</h2>
            <p className="text-muted">Only members of this group can be added to expenses.</p>
          </div>
        </div>

        <div className="card">
          <div className="member-list-modern">
            {group.members.map((m) => {
              const isMemUser = m.user._id.toString() === currentUserId?.toString();
              return (
                <div className="member-row-modern" key={m.user._id}>
                  <div className="member-row-left">
                    <div className="member-avatar">{m.user.name.slice(0, 1).toUpperCase()}</div>
                    <div>
                      <div className="member-name-role">
                        <strong>{m.user.name}</strong>
                        {isMemUser && <span className="tag-you">You</span>}
                        <span className={`role-badge ${m.role === "admin" ? "admin" : "member"}`}>
                          {m.role}
                        </span>
                      </div>
                      <small className="text-muted">{m.user.email}</small>
                    </div>
                  </div>

                  <div className="member-row-right">
                    {isAdmin && m.role !== "admin" && (
                      <button
                        className="btn-danger-outline btn-sm"
                        onClick={() => removeMember(m.user._id, m.user.name)}
                      >
                        Remove
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Add member form (Admin only) */}
          {isAdmin ? (
            <form className="add-member-inline-form mt-4" onSubmit={addMember}>
              <input
                type="email"
                placeholder="Enter registered user's email address..."
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
              <button className="btn-primary" type="submit">
                + Add Member
              </button>
            </form>
          ) : (
            <div className="admin-only-notice mt-4">
              <small className="text-muted">
                ℹ️ Only group admins can invite or remove members.
              </small>
            </div>
          )}
        </div>
      </section>

      {/* Record Settlement Modal */}
      {showSettleModal && (
        <div className="modal-backdrop" onClick={() => setShowSettleModal(false)}>
          <div className="modal-dialog card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Record Settlement Payment</h3>
              <button className="btn-close" onClick={() => setShowSettleModal(false)}>
                ✕
              </button>
            </div>

            <form onSubmit={handleRecordSettlement} className="modal-form">
              <div className="form-group">
                <label>Payer (Who paid?)</label>
                <select
                  value={settleFrom}
                  onChange={(e) => setSettleFrom(e.target.value)}
                  required
                >
                  {group.members.map((m) => (
                    <option key={m.user._id} value={m.user._id}>
                      {m.user.name} ({m.user.email})
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label>Recipient (Who received?)</label>
                <select
                  value={settleTo}
                  onChange={(e) => setSettleTo(e.target.value)}
                  required
                >
                  {group.members.map((m) => (
                    <option key={m.user._id} value={m.user._id}>
                      {m.user.name} ({m.user.email})
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label>Amount (₹)</label>
                <input
                  type="number"
                  step="0.01"
                  min="0.01"
                  placeholder="e.g. 500.00"
                  value={settleAmount}
                  onChange={(e) => setSettleAmount(e.target.value)}
                  required
                />
              </div>

              <div className="form-group">
                <label>Note (Optional)</label>
                <input
                  type="text"
                  placeholder="e.g. UPI payment, Cash, Google Pay"
                  value={settleNote}
                  onChange={(e) => setSettleNote(e.target.value)}
                />
              </div>

              <div className="modal-actions">
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => setShowSettleModal(false)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn-primary"
                  disabled={busy === "recording-settle"}
                >
                  {busy === "recording-settle" ? "Saving..." : "Save Settlement"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}
