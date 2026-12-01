import { useState, type FormEvent } from 'react';
import { useAppSelector } from '../app/store';
import {
  useCategoriesQuery,
  useCopyBudgetsMutation,
  useDeleteBudgetMutation,
  useSaveBudgetMutation,
  useSummaryQuery,
} from '../features/finance/financeApi';
import { CATEGORY_ICONS, budgetTone, inr } from '../features/finance/utils';
import { errorMessage } from '../app/api';
import MonthPicker from '../components/MonthPicker';

export default function BudgetsPage() {
  const month = useAppSelector((s) => s.month.value);
  const { data: s } = useSummaryQuery(month);
  const { data: cats } = useCategoriesQuery();
  const [save, saveState] = useSaveBudgetMutation();
  const [remove] = useDeleteBudgetMutation();
  const [copy, copyState] = useCopyBudgetsMutation();
  const [category, setCategory] = useState('Food');
  const [limit, setLimit] = useState('');
  const [error, setError] = useState('');

  const spentBy = Object.fromEntries((s?.byCategory || []).map((c) => [c.category, c.total]));
  const totalLimit = s?.budgets.reduce((n, b) => n + b.limit, 0) || 0;
  const totalSpent = s?.budgets.reduce((n, b) => n + b.spent, 0) || 0;

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError('');
    try {
      await save({ category, month, limit: Number(limit) }).unwrap();
      setLimit('');
    } catch (err) {
      setError(errorMessage(err));
    }
  }

  return (
    <div className="container">
      <div className="page-head">
        <MonthPicker />
        <button className="btn" onClick={() => copy(month)} disabled={copyState.isLoading}>Copy last month's budgets</button>
      </div>

      <div className="charts">
        <form className="card stack" onSubmit={submit}>
          <h3>Set a budget</h3>
          <label>
            Category
            <select value={category} onChange={(e) => setCategory(e.target.value)}>
              {cats?.expense.map((c) => <option key={c}>{c}</option>)}
            </select>
          </label>
          <label>
            Monthly limit (₹)
            <input type="number" min={1} value={limit} onChange={(e) => setLimit(e.target.value)} required />
          </label>
          <small className="muted">Spent so far in {category}: {inr(spentBy[category] || 0)}</small>
          {error && <p className="error">{error}</p>}
          <button className="btn primary" disabled={saveState.isLoading}>Save budget</button>
        </form>
        <div className="card stack">
          <h3>Overview</h3>
          <div className="row between"><span>Total budgeted</span><strong>{inr(totalLimit)}</strong></div>
          <div className="row between"><span>Spent in budgeted categories</span><strong>{inr(totalSpent)}</strong></div>
          <div className="row between"><span>Remaining</span><strong className={totalLimit - totalSpent >= 0 ? 'pos' : 'neg'}>{inr(totalLimit - totalSpent)}</strong></div>
          {totalLimit > 0 && (
            <div className="bar big"><div className={`fill ${budgetTone((totalSpent / totalLimit) * 100)}`} style={{ width: `${Math.min(100, (totalSpent / totalLimit) * 100)}%` }} /></div>
          )}
        </div>
      </div>

      <div className="budget-grid">
        {s?.budgets.length === 0 && <div className="card muted empty">No budgets for this month yet.</div>}
        {s?.budgets.map((b) => (
          <div key={b._id} className="card stack">
            <div className="row between">
              <strong>{CATEGORY_ICONS[b.category]} {b.category}</strong>
              <button className="btn sm danger" onClick={() => remove(b._id)}>Remove</button>
            </div>
            <div className="bar"><div className={`fill ${budgetTone(b.percent)}`} style={{ width: `${Math.min(100, b.percent)}%` }} /></div>
            <div className="row between small">
              <span>{inr(b.spent)} spent</span>
              <span className="muted">{b.percent}% of {inr(b.limit)}</span>
            </div>
            <small className={b.limit - b.spent >= 0 ? 'muted' : 'neg'}>
              {b.limit - b.spent >= 0 ? `${inr(b.limit - b.spent)} left` : `Over by ${inr(b.spent - b.limit)}`}
            </small>
          </div>
        ))}
      </div>
    </div>
  );
}
