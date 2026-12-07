export default function calculateBalances(expenses) {
  const balances = new Map();
  const add = (id, value) => {
    const key = id.toString();
    balances.set(key, (balances.get(key) || 0) + value);
  };

  for (const expense of expenses) {
    add(expense.paidBy._id || expense.paidBy, expense.amount);
    for (const split of expense.splits) add(split.user._id || split.user, -split.amount);
  }
  return balances;
}
