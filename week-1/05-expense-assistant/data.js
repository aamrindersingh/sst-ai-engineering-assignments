export const expenses = [
  { id: 1, category: 'food', amount: 450 },
  { id: 2, category: 'travel', amount: 1200 },
  { id: 3, category: 'shopping', amount: 2500 },
  { id: 4, category: 'food', amount: 800 },
  { id: 5, category: 'entertainment', amount: 1500 },
  { id: 6, category: 'travel', amount: 600 },
  { id: 7, category: 'food', amount: 950 },
  { id: 8, category: 'shopping', amount: 3000 },
  { id: 9, category: 'utilities', amount: 1800 },
  { id: 10, category: 'entertainment', amount: 700 },
];

export const monthlyBudget = 20000;

export function totalExpenses(list = expenses) {
  return list.reduce((sum, item) => sum + item.amount, 0);
}

export function categoryExpenses(category, list = expenses) {
  const name = category.trim().toLowerCase();
  const rows = list.filter((item) => item.category === name);
  if (rows.length === 0) {
    return { found: false, category: name, message: `No expenses are recorded for "${name}".` };
  }
  return { found: true, category: name, total: totalExpenses(rows), entries: rows.length };
}

export function expenseBreakdown(list = expenses) {
  const totals = {};
  for (const item of list) totals[item.category] = (totals[item.category] ?? 0) + item.amount;
  const ranked = Object.entries(totals)
    .map(([category, total]) => ({ category, total }))
    .sort((a, b) => b.total - a.total);
  return { breakdown: ranked, highestCategory: ranked[0]?.category ?? null };
}

export function budgetStatus(extraSpend = 0, list = expenses, budget = monthlyBudget) {
  const total = totalExpenses(list);
  const remaining = budget - total;
  const status = { budget, total, remaining, currency: 'INR' };
  if (extraSpend > 0) {
    status.plannedExtraSpend = extraSpend;
    status.remainingAfterExtra = remaining - extraSpend;
    status.withinBudget = remaining - extraSpend >= 0;
    status.overBudgetBy = Math.max(0, extraSpend - remaining);
  }
  return status;
}
