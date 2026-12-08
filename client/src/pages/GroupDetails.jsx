import { memo, useCallback, useEffect, useMemo, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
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

const SettlementSuggestionRow = memo(function SettlementSuggestionRow({
  settlement,
  currentUserId,
  onMarkPaid
}) {
  return (
    <div className="card settlement-row">
      <div className="settlement-parties">
        <span className="party-payer">
          <strong>{settlement.from.name}</strong>
          {settlement.from.user === currentUserId && <span className="tag-you">You</span>}
        </span>
        <span className="settle-arrow">
          pays <strong className="text-indigo">₹{money(settlement.amount)}</strong> to
        </span>
        <span className="party-payee">
          <strong>{settlement.to.name}</strong>
          {settlement.to.user === currentUserId && <span className="tag-you">You</span>}
        </span>
      </div>
      <button
        type="button"
        className="btn-primary btn-sm"
        onClick={() => onMarkPaid(settlement)}
      >
        Mark Paid
      </button>
    </div>
  );
});

const BalanceCard = memo(function BalanceCard({ balanceItem, isUser }) {
  const gets = balanceItem.balance > 0;
  const owes = balanceItem.balance < 0;

  return (
    <div className={`card balance-item-card ${isUser ? "highlight-user" : ""}`}>
      <div className="balance-item-header">
        <div className="member-avatar">{balanceItem.name.slice(0, 1).toUpperCase()}</div>
        <div className="member-details">
          <span className="member-name">
            {balanceItem.name} {isUser && <span className="tag-you">You</span>}
          </span>
          <small className="text-muted">{balanceItem.email}</small>
        </div>
      </div>

      <div className="balance-item-footer">
        <span className={`status-pill ${gets ? "status-gets" : owes ? "status-owes" : "status-settled"}`}>
          {gets && "Should Receive"}
          {owes && "Needs to Pay"}
          {!gets && !owes && "Settled"}
        </span>
        <strong className={`balance-value ${gets ? "text-emerald" : owes ? "text-rose" : "text-muted"}`}>
          {balanceItem.balance === 0 ? "₹0.00" : `${gets ? "+" : "-"}₹${money(balanceItem.balance)}`}
        </strong>
      </div>
    </div>
  );
});

const ExpenseCard = memo(function ExpenseCard({
  expense,
  currentUserId,
  isAdmin,
  isExpanded,
  onToggleExpand,
  onDelete
}) {
  const canDelete = expense.paidBy._id.toString() === currentUserId?.toString() || isAdmin;

  return (
    <div className="card expense-card">
      <div className="expense-main-row" onClick={() => onToggleExpand(expense._id)}>
        <div className="expense-icon-block">
          <span className="cat-icon-lg">{categoryIcons[expense.category] || "🏷️"}</span>
        </div>

        <div className="expense-details">
          <div className="expense-title-row">
            <h3>{expense.description}</h3>
            <span className="expense-category-badge">{expense.category}</span>
            <span className="expense-split-badge">{expense.splitType}</span>
          </div>

          <div className="expense-subtext">
            <span>
              Paid by <strong>{expense.paidBy.name}</strong>
            </span>
            <span>·</span>
            <span>{new Date(expense.createdAt).toLocaleDateString()}</span>
            <span>·</span>
            <span>
              {expense.participants.length} participant
              {expense.participants.length !== 1 ? "s" : ""}
            </span>
          </div>
        </div>

        <div className="expense-amount-actions">
          <strong className="expense-total-amount">₹{money(expense.amount)}</strong>
          <div className="expense-action-buttons" onClick={(ev) => ev.stopPropagation()}>
            <button
              type="button"
              className="btn-text-action"
              onClick={() => onToggleExpand(expense._id)}
              title="View split breakdown"
            >
              {isExpanded ? "Hide Breakdown ▲" : "View Breakdown ▼"}
            </button>
            {canDelete && (
              <button
                type="button"
                className="btn-icon-danger"
                onClick={() => onDelete(expense._id, expense.description)}
                title="Delete expense"
              >
                🗑️
              </button>
            )}
          </div>
        </div>
      </div>

      {isExpanded && (
        <div className="expense-split-breakdown">
          <div className="breakdown-title">
            <span>Participant Breakdown ({expense.splitType} split)</span>
          </div>
          <div className="breakdown-grid">
            {expense.splits.map((s) => {
              const isPartUser = s.user._id.toString() === currentUserId?.toString();
              return (
                <div className="breakdown-item" key={s.user._id}>
                  <div className="breakdown-user">
                    <span className="avatar-sm">{s.user.name.slice(0, 1)}</span>
                    <span>
                      {s.user.name} {isPartUser && <span className="tag-you">You</span>}
                    </span>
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
});

const HistoryItem = memo(function HistoryItem({
  settlement,
  currentUserId,
  isAdmin,
  onDelete
}) {
  const canDeleteSettle =
    settlement.from._id.toString() === currentUserId?.toString() ||
    settlement.to._id.toString() === currentUserId?.toString() ||
    isAdmin;

  return (
    <div className="card history-item-card">
      <div className="history-info">
        <span className="history-badge">Paid</span>
        <span>
          <strong>{settlement.from.name}</strong> transferred to{" "}
          <strong>{settlement.to.name}</strong>
        </span>
        {settlement.note && <small className="history-note">"{settlement.note}"</small>}
      </div>

      <div className="history-right">
        <strong className="text-emerald">₹{money(settlement.amount)}</strong>
        <small className="text-muted">
          {new Date(settlement.createdAt).toLocaleDateString()}
        </small>
        {canDeleteSettle && (
          <button
            type="button"
            className="btn-icon-danger ml-2"
            onClick={() => onDelete(settlement._id)}
            title="Delete settlement record"
          >
            ✕
          </button>
        )}
      </div>
    </div>
  );
});

const MemberRow = memo(function MemberRow({ member, isCurrentUser, isAdmin, onRemove }) {
  return (
    <div className="member-row-modern">
      <div className="member-row-left">
        <div className="member-avatar">{member.user.name.slice(0, 1).toUpperCase()}</div>
        <div>
          <div className="member-name-role">
            <strong>{member.user.name}</strong>
            {isCurrentUser && <span className="tag-you">You</span>}
            <span className={`role-badge ${member.role === "admin" ? "admin" : "member"}`}>
              {member.role}
            </span>
          </div>
          <small className="text-muted">{member.user.email}</small>
        </div>
      </div>

      <div className="member-row-right">
        {isAdmin && member.role !== "admin" && (
          <button
            type="button"
            className="btn-danger-outline btn-sm"
            onClick={() => onRemove(member.user._id, member.user.name)}
          >
            Remove
          </button>
        )}
      </div>
    </div>
  );
});

const AddMemberForm = memo(function AddMemberForm({ onAddMember }) {
  const [email, setEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const trimmed = email.trim();
    if (!trimmed) return;
    setSubmitting(true);
    const added = await onAddMember(trimmed);
    setSubmitting(false);
    if (added) setEmail("");
  };

  return (
    <form className="add-member-inline-form mt-4" onSubmit={handleSubmit}>
      <label htmlFor="add-member-email" className="sr-only">
        Member Email Address
      </label>
      <input
        id="add-member-email"
        type="email"
        aria-label="Member email address"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        required
      />
      <button className="btn-primary" type="submit" disabled={submitting}>
        {submitting ? "Adding..." : "+ Add Member"}
      </button>
    </form>
  );
});

const SettleModal = memo(function SettleModal({
  members,
  initialValues,
  busy,
  onClose,
  onSubmit
}) {
  const [settleFrom, setSettleFrom] = useState(initialValues.from);
  const [settleTo, setSettleTo] = useState(initialValues.to);
  const [settleAmount, setSettleAmount] = useState(initialValues.amount);
  const [settleNote, setSettleNote] = useState(initialValues.note);

  const handleSubmit = (e) => {
    e.preventDefault();
    onSubmit({
      from: settleFrom,
      to: settleTo,
      amount: settleAmount,
      note: settleNote
    });
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-dialog card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h3>Record Settlement Payment</h3>
          <button
            type="button"
            className="btn-close"
            aria-label="Close modal"
            onClick={onClose}
          >
            ✕
          </button>
        </div>

        <form onSubmit={handleSubmit} className="modal-form">
          <div className="form-group">
            <label htmlFor="settle-from">Payer (Who paid?)</label>
            <select
              id="settle-from"
              value={settleFrom}
              onChange={(e) => setSettleFrom(e.target.value)}
              required
            >
              {members.map((m) => (
                <option key={m.user._id} value={m.user._id}>
                  {m.user.name} ({m.user.email})
                </option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label htmlFor="settle-to">Recipient (Who received?)</label>
            <select
              id="settle-to"
              value={settleTo}
              onChange={(e) => setSettleTo(e.target.value)}
              required
            >
              {members.map((m) => (
                <option key={m.user._id} value={m.user._id}>
                  {m.user.name} ({m.user.email})
                </option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label htmlFor="settle-amount">Amount (₹)</label>
            <input
              id="settle-amount"
              type="number"
              step="0.01"
              min="0.01"
              value={settleAmount}
              onChange={(e) => setSettleAmount(e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="settle-note">Note (Optional)</label>
            <input
              id="settle-note"
              type="text"
              value={settleNote}
              onChange={(e) => setSettleNote(e.target.value)}
            />
          </div>

          <div className="modal-actions">
            <button type="button" className="btn-secondary" onClick={onClose}>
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
  );
});

export default function GroupDetails() {
  const { id } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const { user: currentUser } = useAuth();

  const [group, setGroup] = useState(null);
  const [expenses, setExpenses] = useState([]);
  const [balances, setBalances] = useState([]);
  const [suggested, setSuggested] = useState([]);
  const [history, setHistory] = useState([]);
  const [error, setError] = useState("");
  const [successMsg, setSuccessMsg] = useState(location.state?.successMsg || "");
  const [busy, setBusy] = useState("");
  const [loading, setLoading] = useState(true);

  const [settleModalInitial, setSettleModalInitial] = useState(null);
  const [expandedExpense, setExpandedExpense] = useState(null);

  usePageTitle(
    group ? group.name : "Group Details",
    "View group expenses, member balances, settlement history, and suggested payments."
  );

  useEffect(() => {
    if (location.state?.successMsg) {
      window.history.replaceState({}, "");
    }
  }, [location.state]);

  const loadData = useCallback(async () => {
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
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    setLoading(true);
    loadData();
  }, [loadData]);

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

  const dismissSuccess = useCallback(() => setSuccessMsg(""), []);

  const addMember = useCallback(
    async (memberEmail) => {
      setError("");
      setSuccessMsg("");

      try {
        await api.post(`/groups/${id}/members`, { email: memberEmail });
        setSuccessMsg("Member added successfully!");
        await loadData();
        return true;
      } catch (e) {
        setError(e.response?.data?.message || "Could not add member");
        return false;
      }
    },
    [id, loadData]
  );

  const removeMember = useCallback(
    async (userId, memberName) => {
      if (!window.confirm(`Are you sure you want to remove ${memberName} from this group?`)) {
        return;
      }
      setError("");
      setSuccessMsg("");

      try {
        await api.delete(`/groups/${id}/members/${userId}`);
        setSuccessMsg(`${memberName} removed.`);
        await loadData();
      } catch (e) {
        setError(e.response?.data?.message || "Could not remove member");
      }
    },
    [id, loadData]
  );

  const openQuickSettle = useCallback((s) => {
    setError("");
    setSettleModalInitial({
      from: s.from.user,
      to: s.to.user,
      amount: (s.amount / 100).toFixed(2),
      note: "Settlement payment"
    });
  }, []);

  const openNewSettle = useCallback(() => {
    if (!group || group.members.length < 2) {
      setSuccessMsg("");
      setError("Add at least two members to the group before recording a settlement.");
      return;
    }
    setError("");
    setSettleModalInitial({
      from: group.members[0].user._id,
      to: group.members[1].user._id,
      amount: "",
      note: ""
    });
  }, [group]);

  const closeSettleModal = useCallback(() => setSettleModalInitial(null), []);

  const handleRecordSettlement = useCallback(
    async ({ from, to, amount, note }) => {
      setError("");
      setSuccessMsg("");

      const paise = Math.round(Number(amount) * 100);
      if (!paise || paise <= 0) {
        setError("Please enter a valid positive settlement amount");
        return;
      }
      if (from === to) {
        setError("Payer and recipient cannot be the same person");
        return;
      }

      try {
        setBusy("recording-settle");
        await api.post(`/settlements/group/${id}`, {
          from,
          to,
          amount: paise,
          note
        });
        setSettleModalInitial(null);
        setSuccessMsg("Settlement payment recorded successfully!");
        await loadData();
      } catch (e) {
        setError(e.response?.data?.message || "Could not record settlement");
      } finally {
        setBusy("");
      }
    },
    [id, loadData]
  );

  const handleDeleteExpense = useCallback(
    async (expenseId, description) => {
      if (
        !window.confirm(
          `Are you sure you want to delete the expense "${description}"? Balances will be recalculated.`
        )
      ) {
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
    },
    [loadData]
  );

  const handleDeleteSettlement = useCallback(
    async (settlementId) => {
      if (
        !window.confirm(
          "Are you sure you want to undo/delete this settlement record? Balances will adjust accordingly."
        )
      ) {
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
    },
    [loadData]
  );

  const handleDeleteGroup = useCallback(async () => {
    if (
      !group ||
      !window.confirm(
        `Delete "${group.name}"? This will permanently remove the group, all its expenses, and its settlement history.`
      )
    ) {
      return;
    }
    setError("");
    setSuccessMsg("");

    try {
      setBusy("deleting-group");
      await api.delete(`/groups/${id}`);
      navigate("/groups", {
        state: { successMsg: `Group "${group.name}" deleted successfully.` }
      });
    } catch (e) {
      setError(e.response?.data?.message || "Failed to delete group");
      setBusy("");
    }
  }, [group, id, navigate]);

  const toggleExpenseExpand = useCallback((expenseId) => {
    setExpandedExpense((prev) => (prev === expenseId ? null : expenseId));
  }, []);

  if (loading) {
    return (
      <main className="page">
        <div className="card text-center p-8">
          <div className="spinner"></div>
          <p className="mt-4 text-muted">Loading group details...</p>
        </div>
      </main>
    );
  }

  if (!group) {
    return (
      <main className="page page-narrow">
        <div className="card not-found-card">
          <span className="badge-pill">UNAVAILABLE</span>
          <h1>Group not found</h1>
          <p className="text-muted">{error || "We could not load this group."}</p>
          <div className="not-found-actions">
            <Link className="btn-primary" to="/groups">
              ← Back to Groups
            </Link>
          </div>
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
          <button type="button" className="btn-secondary" onClick={openNewSettle}>
            💳 Settle Up
          </button>
          <Link className="btn-primary" to={`/groups/${id}/expenses/add`}>
            + Add Expense
          </Link>
          {isAdmin && (
            <button
              type="button"
              className="btn-danger-outline"
              onClick={handleDeleteGroup}
              disabled={busy === "deleting-group"}
            >
              {busy === "deleting-group" ? "Deleting..." : "Delete Group"}
            </button>
          )}
        </div>
      </div>

      {error && <div className="alert-box error">{error}</div>}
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

      {/* Stats Summary */}
      <div className="stats-grid">
        <div className="stat-card card">
          <span className="stat-title">Total Group Spend</span>
          <strong className="stat-value text-indigo">₹{money(totalSpent)}</strong>
          <small className="stat-help">Across {expenses.length} expenses</small>
        </div>
        <div className="stat-card card">
          <span className="stat-title">Members</span>
          <strong className="stat-value">{group.members.length}</strong>
          <small className="stat-help">Active participants</small>
        </div>
        <div className="stat-card card">
          <span className="stat-title">Expenses</span>
          <strong className="stat-value">{expenses.length}</strong>
          <small className="stat-help">Recorded items</small>
        </div>
        <div className="stat-card card">
          <span className="stat-title">Pending Settlements</span>
          <strong className={`stat-value ${suggested.length ? "text-amber" : "text-emerald"}`}>
            {suggested.length}
          </strong>
          <small className="stat-help">
            {suggested.length ? "Suggested payments" : "All settled up"}
          </small>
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
          <button type="button" className="btn-secondary btn-sm" onClick={openNewSettle}>
            + Custom Payment
          </button>
        </div>

        {suggested.length > 0 ? (
          <div className="stack">
            {suggested.map((s) => (
              <SettlementSuggestionRow
                key={`${s.from.user}-${s.to.user}`}
                settlement={s}
                currentUserId={currentUserId}
                onMarkPaid={openQuickSettle}
              />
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
          {balances.map((b) => (
            <BalanceCard
              key={b.user}
              balanceItem={b}
              isUser={b.user.toString() === currentUserId?.toString()}
            />
          ))}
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
          {expenses.map((e) => (
            <ExpenseCard
              key={e._id}
              expense={e}
              currentUserId={currentUserId}
              isAdmin={isAdmin}
              isExpanded={expandedExpense === e._id}
              onToggleExpand={toggleExpenseExpand}
              onDelete={handleDeleteExpense}
            />
          ))}

          {!expenses.length && (
            <div className="card empty-state">
              <div className="empty-icon">🧾</div>
              <h3>No expenses recorded yet</h3>
              <p className="text-muted">
                Add your first expense to begin tracking splits and balances.
              </p>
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
            {history.map((s) => (
              <HistoryItem
                key={s._id}
                settlement={s}
                currentUserId={currentUserId}
                isAdmin={isAdmin}
                onDelete={handleDeleteSettlement}
              />
            ))}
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
            {group.members.map((m) => (
              <MemberRow
                key={m.user._id}
                member={m}
                isCurrentUser={m.user._id.toString() === currentUserId?.toString()}
                isAdmin={isAdmin}
                onRemove={removeMember}
              />
            ))}
          </div>

          {isAdmin ? (
            <AddMemberForm onAddMember={addMember} />
          ) : (
            <div className="admin-only-notice mt-4">
              <small className="text-muted">
                ℹ️ Only group admins can invite or remove members.
              </small>
            </div>
          )}
        </div>
      </section>

      {settleModalInitial && (
        <SettleModal
          members={group.members}
          initialValues={settleModalInitial}
          busy={busy}
          onClose={closeSettleModal}
          onSubmit={handleRecordSettlement}
        />
      )}
    </main>
  );
}
