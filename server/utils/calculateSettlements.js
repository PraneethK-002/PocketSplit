export default function calculateSettlements(balances, users) {
  const creditors = [], debtors = [];
  for (const user of users) {
    const amount = balances.get(user._id.toString()) || 0;
    if (amount > 0) creditors.push({ user:user._id.toString(), name:user.name, amount });
    if (amount < 0) debtors.push({ user:user._id.toString(), name:user.name, amount:-amount });
  }
  creditors.sort((a,b)=>b.amount-a.amount);
  debtors.sort((a,b)=>b.amount-a.amount);

  const result = [];
  let i=0,j=0;
  while(i<creditors.length && j<debtors.length) {
    const amount = Math.min(creditors[i].amount, debtors[j].amount);
    result.push({ from:{user:debtors[j].user,name:debtors[j].name}, to:{user:creditors[i].user,name:creditors[i].name}, amount });
    creditors[i].amount -= amount;
    debtors[j].amount -= amount;
    if (creditors[i].amount === 0) i++;
    if (debtors[j].amount === 0) j++;
  }
  return result;
}
