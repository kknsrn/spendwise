export const inr = (n: number) =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(n);

export function currentMonth(d = new Date()) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

export function shiftMonth(month: string, delta: number) {
  const [y, m] = month.split('-').map(Number);
  return currentMonth(new Date(y, m - 1 + delta, 1));
}

export function monthLabel(month: string, short = false) {
  const [y, m] = month.split('-').map(Number);
  return new Date(y, m - 1, 1).toLocaleDateString('en-IN', { month: short ? 'short' : 'long', year: short ? undefined : 'numeric' });
}

export function budgetTone(percent: number) {
  if (percent >= 100) return 'over';
  if (percent >= 80) return 'warn';
  return 'ok';
}

export const CATEGORY_ICONS: Record<string, string> = {
  Food: '🍔', Rent: '🏠', Transport: '🚇', Shopping: '🛍️', Bills: '💡', Health: '💪', Entertainment: '🎬',
  Education: '📚', Travel: '✈️', Salary: '💼', Freelance: '💻', Investments: '📈', Gift: '🎁', Other: '📦',
};

export const CHART_COLORS = ['#16a34a', '#2563eb', '#f59e0b', '#db2777', '#7c3aed', '#0891b2', '#ea580c', '#64748b', '#84cc16', '#e11d48'];
