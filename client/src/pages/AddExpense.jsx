import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate, useParams, Link } from "react-router-dom";
import api from "../services/api";
import usePageTitle from "../utils/usePageTitle";

const categoryList = [
  { id: "food", label: "🍔 Food & Drinks" },
  { id: "travel", label: "✈️ Travel & Fuel" },
  { id: "accommodation", label: "🏨 Rent & Stay" },
  { id: "entertainment", label: "🎬 Movies & Fun" },
  { id: "shopping", label: "🛍️ Shopping" },
  { id: "education", label: "📚 Books & College" },
  { id: "utilities", label: "💡 Bills & Utilities" },
  { id: "other", label: "🏷️ General / Other" }
];

export default function AddExpense() {
  const { id } = useParams();
  const nav = useNavigate();

  const [group, setGroup] = useState(null);
  const [description, setDescription] = useState("");
  const [amount, setAmount] = useState("");
  const [paidBy, setPaidBy] = useState("");
  const [participants, setParticipants] = useState([]);
  const [splitType, setSplitType] = useState("equal");
  const [values, setValues] = useState({});
  const [category, setCategory] = useState("food");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [loadingGroup, setLoadingGroup] = useState(true);

  usePageTitle(
    group ? `Add Expense — ${group.name}` : "Add Expense",
    "Record a shared group expense and split costs equally, by percentage, or by exact amounts."
  );

  useEffect(() => {
    let active = true;
    setLoadingGroup(true);
    api
      .get(`/groups/${id}`)
      .then((r) => {
        if (!active) return;
        const grp = r.data.group;
        setGroup(grp);
        if (grp.members?.length > 0) {
          setPaidBy(grp.members[0].user._id);
          // Default all members as participants
          setParticipants(grp.members.map((m) => m.user._id));
        }
      })
      .catch((e) => {
        if (active) setError(e.response?.data?.message || "Failed to load group");
      })
      .finally(() => {
        if (active) setLoadingGroup(false);
      });
    return () => {
      active = false;
    };
  }, [id]);

  const memberById = useMemo(() => {
    const map = new Map();
    if (group?.members) {
      for (const m of group.members) {
        map.set(m.user._id, m);
      }
    }
    return map;
  }, [group]);

  const toggleParticipant = useCallback((userId) => {
    setParticipants((prev) =>
      prev.includes(userId) ? prev.filter((x) => x !== userId) : [...prev, userId]
    );
  }, []);

  const selectAllParticipants = useCallback(() => {
    if (!group) return;
    setParticipants(group.members.map((m) => m.user._id));
  }, [group]);

  const deselectAllParticipants = useCallback(() => {
    setParticipants([]);
  }, []);

  // Equal split calculation helper
  const parsedTotal = Number(amount) || 0;
  const equalSharePerPerson = useMemo(() => {
    if (!participants.length || parsedTotal <= 0) return 0;
    return (parsedTotal / participants.length).toFixed(2);
  }, [participants.length, parsedTotal]);

  // Percentage split sum helper
  const currentPercentageSum = useMemo(() => {
    if (splitType !== "percentage") return 0;
    return participants.reduce((sum, uid) => sum + (Number(values[uid]) || 0), 0);
  }, [splitType, participants, values]);

  // Exact amount sum helper
  const currentExactSum = useMemo(() => {
    if (splitType !== "exact") return 0;
    return participants.reduce((sum, uid) => sum + (Number(values[uid]) || 0), 0);
  }, [splitType, participants, values]);

  const distributePercentagesEvenly = useCallback(() => {
    if (!participants.length) return;
    const count = participants.length;
    const base = Math.floor((100 / count) * 100) / 100;
    const newVals = {};
    let running = 0;
    participants.forEach((uid, idx) => {
      if (idx === count - 1) {
        newVals[uid] = (100 - running).toFixed(2);
      } else {
        newVals[uid] = base.toFixed(2);
        running += base;
      }
    });
    setValues(newVals);
  }, [participants]);

  const submit = async (e) => {
    e.preventDefault();
    setError("");

    if (!description.trim()) {
      setError("Please enter an expense description");
      return;
    }

    const totalPaise = Math.round(parsedTotal * 100);
    if (totalPaise <= 0) {
      setError("Amount must be greater than zero");
      return;
    }

    if (!participants.length) {
      setError("At least one participant must be selected for this expense");
      return;
    }

    if (splitType === "percentage") {
      const sum = currentPercentageSum;
      if (Math.abs(sum - 100) > 0.01) {
        setError(`Percentages must add up to exactly 100%. Current sum: ${sum.toFixed(2)}%`);
        return;
      }
    }

    if (splitType === "exact") {
      const sum = currentExactSum;
      if (Math.abs(sum - parsedTotal) > 0.01) {
        setError(
          `Exact amounts must equal the total amount (₹${parsedTotal.toFixed(2)}). Current total: ₹${sum.toFixed(2)}`
        );
        return;
      }
    }

    try {
      setLoading(true);
      const payload = {
        groupId: id,
        description: description.trim(),
        amount: totalPaise,
        paidBy,
        participants,
        splitType,
        category
      };

      if (splitType === "percentage") {
        payload.percentages = participants.map((u) => Number(values[u] || 0));
      }

      if (splitType === "exact") {
        payload.exactAmounts = participants.map((u) =>
          Math.round(Number(values[u] || 0) * 100)
        );
      }

      await api.post("/expenses", payload);
      nav(`/groups/${id}`, {
        state: { successMsg: `Expense "${description.trim()}" added successfully!` }
      });
    } catch (e) {
      setError(e.response?.data?.message || "Failed to add expense");
    } finally {
      setLoading(false);
    }
  };

  if (loadingGroup) {
    return (
      <main className="page">
        <div className="card text-center p-8">
          <div className="spinner"></div>
          <p className="mt-4 text-muted">Loading group information...</p>
        </div>
      </main>
    );
  }

  if (!group) {
    return (
      <main className="page page-narrow">
        <div className="card not-found-card">
          <span className="badge-pill">UNAVAILABLE</span>
          <h1>Could not load group</h1>
          <p className="text-muted">{error || "This group could not be found."}</p>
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
    <main className="page page-narrow">
      <div className="form-header">
        <Link className="link-back" to={`/groups/${id}`}>
          ← Back to {group.name}
        </Link>
        <h1>Add New Expense</h1>
        <p className="text-muted">
          Record who paid, who participated, and how the cost should be split.
        </p>
      </div>

      <form className="card form-modern" onSubmit={submit}>
        {error && <div className="alert-box error">{error}</div>}

        <div className="form-group">
          <label htmlFor="expense-desc">Description</label>
          <input
            id="expense-desc"
            type="text"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            required
          />
        </div>

        <div className="form-row-2">
          <div className="form-group">
            <label htmlFor="expense-amount">Total Amount (₹)</label>
            <input
              id="expense-amount"
              type="number"
              min="0.01"
              step="0.01"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="expense-category">Category</label>
            <select
              id="expense-category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            >
              {categoryList.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="form-group">
          <label htmlFor="expense-payer">Paid by</label>
          <select
            id="expense-payer"
            value={paidBy}
            onChange={(e) => setPaidBy(e.target.value)}
          >
            {group.members.map((m) => (
              <option key={m.user._id} value={m.user._id}>
                {m.user.name} ({m.user.email})
              </option>
            ))}
          </select>
        </div>

        {/* Participants Selection Fieldset */}
        <div className="form-group">
          <div className="participants-header">
            <label>Who participated in this expense?</label>
            <div className="selection-quick-actions">
              <button
                type="button"
                className="btn-link"
                onClick={selectAllParticipants}
              >
                Select All
              </button>
              <span>·</span>
              <button
                type="button"
                className="btn-link"
                onClick={deselectAllParticipants}
              >
                Deselect All
              </button>
            </div>
          </div>
          <small className="field-hint">
            Important: Only select people who actually participated (e.g. only members who ate or took the ride).
          </small>

          <div className="participants-checkbox-grid">
            {group.members.map((m) => {
              const isChecked = participants.includes(m.user._id);
              return (
                <label
                  className={`participant-pill-label ${isChecked ? "checked" : ""}`}
                  key={m.user._id}
                >
                  <input
                    type="checkbox"
                    checked={isChecked}
                    onChange={() => toggleParticipant(m.user._id)}
                  />
                  <span className="participant-pill-name">{m.user.name}</span>
                </label>
              );
            })}
          </div>
        </div>

        {/* Split Type Selector */}
        <div className="form-group">
          <label htmlFor="expense-split-type">Split Type</label>
          <select
            id="expense-split-type"
            value={splitType}
            onChange={(e) => setSplitType(e.target.value)}
          >
            <option value="equal">Equal Split (1/N per person)</option>
            <option value="percentage">Percentage Split (%)</option>
            <option value="exact">Exact Amount Split (₹)</option>
          </select>
        </div>

        {/* Equal Split Preview Helper */}
        {splitType === "equal" && (
          <div className="split-helper-banner">
            <span className="helper-icon">💡</span>
            <div>
              <strong>
                ₹{equalSharePerPerson} per person
              </strong>
              <small className="text-muted block">
                Split equally among {participants.length} participant
                {participants.length !== 1 ? "s" : ""}. Integer paise remainder distributed automatically.
              </small>
            </div>
          </div>
        )}

        {/* Percentage Split Inputs & Helper */}
        {splitType === "percentage" && (
          <div className="custom-split-section">
            <div className="custom-split-header">
              <span className="split-status-label">
                Total Percentage:{" "}
                <strong
                  className={
                    Math.abs(currentPercentageSum - 100) < 0.01
                      ? "text-emerald"
                      : "text-rose"
                  }
                >
                  {currentPercentageSum.toFixed(1)}% / 100%
                </strong>
              </span>
              <button
                type="button"
                className="btn-secondary btn-sm"
                onClick={distributePercentagesEvenly}
              >
                Distribute Evenly %
              </button>
            </div>

            <div className="split-inputs-stack">
              {participants.map((uid) => {
                const member = memberById.get(uid);
                const userPercent = Number(values[uid]) || 0;
                const userRupees = parsedTotal
                  ? ((parsedTotal * userPercent) / 100).toFixed(2)
                  : "0.00";

                return (
                  <div className="split-input-row" key={uid}>
                    <span className="split-member-name">{member?.user.name}</span>
                    <div className="split-input-container">
                      <input
                        type="number"
                        min="0"
                        max="100"
                        step="0.01"
                        aria-label={`Percentage for ${member?.user.name || "member"}`}
                        value={values[uid] || ""}
                        onChange={(e) =>
                          setValues((prev) => ({ ...prev, [uid]: e.target.value }))
                        }
                      />
                      <span className="input-suffix">%</span>
                    </div>
                    <span className="split-computed-amount">₹{userRupees}</span>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Exact Amount Split Inputs & Helper */}
        {splitType === "exact" && (
          <div className="custom-split-section">
            <div className="custom-split-header">
              <span className="split-status-label">
                Entered:{" "}
                <strong
                  className={
                    Math.abs(currentExactSum - parsedTotal) < 0.01 && parsedTotal > 0
                      ? "text-emerald"
                      : "text-rose"
                  }
                >
                  ₹{currentExactSum.toFixed(2)} / ₹{parsedTotal.toFixed(2)}
                </strong>
              </span>
              {parsedTotal > 0 && (
                <span className="split-diff-indicator text-muted">
                  {Math.abs(parsedTotal - currentExactSum) > 0.01
                    ? `Diff: ₹${Math.abs(parsedTotal - currentExactSum).toFixed(2)}`
                    : "✓ Exact match"}
                </span>
              )}
            </div>

            <div className="split-inputs-stack">
              {participants.map((uid) => {
                const member = memberById.get(uid);
                return (
                  <div className="split-input-row" key={uid}>
                    <span className="split-member-name">{member?.user.name}</span>
                    <div className="split-input-container">
                      <span className="input-prefix">₹</span>
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        aria-label={`Exact amount for ${member?.user.name || "member"}`}
                        value={values[uid] || ""}
                        onChange={(e) =>
                          setValues((prev) => ({ ...prev, [uid]: e.target.value }))
                        }
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        <div className="form-submit-row">
          <Link className="btn-secondary" to={`/groups/${id}`}>
            Cancel
          </Link>
          <button className="btn-primary" type="submit" disabled={loading}>
            {loading ? "Saving Expense..." : "Save Expense"}
          </button>
        </div>
      </form>
    </main>
  );
}
