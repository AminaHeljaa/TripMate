// Član 2: čista poslovna logika. Nema SQL-a, HTTP-a niti React-a.
export const toCents = (value) => Math.round(Number(value) * 100);

export function calculateDebts(members, expenses, settlements = []) {
  if (!members.length) return { debts: [], totalUnsettled: 0, balances: [] };
  // Stabilni redoslijed: preostali fening dobivaju članovi s manjim ID-jem.
  const ordered = [...members].sort((a, b) => a.id - b.id);
  const active = expenses.filter(expense => !expense.is_settled);
  const total = active.reduce((sum, expense) => sum + toCents(expense.amount), 0);
  const share = Math.floor(total / ordered.length);
  const remainder = total % ordered.length;
  const amounts = new Map(ordered.map((member, index) => [
    Number(member.id), -(share + (index < remainder ? 1 : 0)),
  ]));
  for (const expense of active) {
    const id = Number(expense.paid_by_user_id);
    if (!amounts.has(id)) throw new Error('Platitelj aktivnog troška nije član putovanja.');
    amounts.set(id, amounts.get(id) + toCents(expense.amount));
  }
  for (const payment of settlements) {
    const from = Number(payment.from_user_id);
    const to = Number(payment.to_user_id);
    if (!amounts.has(from) || !amounts.has(to)) throw new Error('Uplata ima nevažećeg člana.');
    const amount = toCents(payment.amount);
    amounts.set(from, amounts.get(from) + amount);
    amounts.set(to, amounts.get(to) - amount);
  }

  const balances = ordered.map(user => ({ userId: Number(user.id), amount: amounts.get(Number(user.id)) / 100 }));
  const debtors = ordered.filter(user => amounts.get(Number(user.id)) < 0)
    .map(user => ({ user, cents: -amounts.get(Number(user.id)) }));
  const creditors = ordered.filter(user => amounts.get(Number(user.id)) > 0)
    .map(user => ({ user, cents: amounts.get(Number(user.id)) }));
  const byAmount = (a, b) => b.cents - a.cents || a.user.id - b.user.id;
  debtors.sort(byAmount);
  creditors.sort(byAmount);

  // Uparivanje traje dok postoji dužnik i povjerilac. I 0,01 KM je dug.
  const debts = [];
  let i = 0, j = 0;
  while (i < debtors.length && j < creditors.length) {
    const debtor = debtors[i], creditor = creditors[j];
    const cents = Math.min(debtor.cents, creditor.cents);
    debts.push({
      id: `${debtor.user.id}->${creditor.user.id}`,
      fromUser: debtor.user,
      toUser: creditor.user,
      amount: cents / 100,
    });
    debtor.cents -= cents;
    creditor.cents -= cents;
    if (debtor.cents === 0) i++;
    if (creditor.cents === 0) j++;
  }

  return { debts, totalUnsettled: total / 100, balances };
}
