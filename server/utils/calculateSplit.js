export default function calculateSplit({ amount, participants, splitType, percentages=[], exactAmounts=[] }) {
  if (!Number.isInteger(amount) || amount <= 0) throw new Error("Amount must be a positive integer in paise");
  if (!participants?.length) throw new Error("At least one participant is required");

  if (splitType === "equal") {
    const base = Math.floor(amount / participants.length);
    const remainder = amount % participants.length;
    return participants.map((user, i) => ({ user, amount: base + (i < remainder ? 1 : 0), percentage:null }));
  }

  if (splitType === "percentage") {
    if (percentages.length !== participants.length) throw new Error("Percentage values must match participants");
    if (percentages.some(v => Number(v) < 0)) throw new Error("Percentages cannot be negative");
    const total = percentages.reduce((s,v) => s + Number(v), 0);
    if (Math.abs(total - 100) > 0.01) throw new Error("Percentages must add up to 100%");
    const values = percentages.map(v => Math.round(amount * Number(v) / 100));
    values[values.length - 1] += amount - values.reduce((s,v)=>s+v,0);
    return participants.map((user,i)=>({ user, amount:values[i], percentage:Number(percentages[i]) }));
  }

  if (splitType === "exact") {
    if (exactAmounts.length !== participants.length) throw new Error("Exact amounts must match participants");
    const values = exactAmounts.map(Number);
    if (values.some(v => !Number.isInteger(v) || v < 0)) throw new Error("Exact amounts must be non-negative integers in paise");
    if (values.reduce((s,v)=>s+v,0) !== amount) throw new Error("Exact split amounts must equal the total expense");
    return participants.map((user,i)=>({ user, amount:values[i], percentage:null }));
  }

  throw new Error("Invalid split type");
}
