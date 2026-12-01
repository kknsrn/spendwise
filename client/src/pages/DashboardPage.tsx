import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Bar, BarChart, CartesianGrid, Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useAppSelector } from '../app/store';
import { useSummaryQuery, useTransactionsQuery } from '../features/finance/financeApi';
import { CATEGORY_ICONS, CHART_COLORS, budgetTone, inr, monthLabel } from '../features/finance/utils';
import MonthPicker from '../components/MonthPicker';
import TransactionModal from '../components/TransactionModal';

export default function DashboardPage() {
  const month = useAppSelector((s) => s.month.value);
  const { data: s, isLoading } = useSummaryQuery(month);
  const { data: recent } = useTransactionsQuery({ month, page: 1 });
  const [adding, setAdding] = useState(false);

  return (
    <div className="container">
      <div className="page-head">
        <MonthPicker />
        <button className="btn primary" onClick={() => setAdding(true)}>+ Add transaction</button>
      </div>

      {isLoading || !s ? (
        <p className="muted">Loading…</p>
      ) : (
        <>
          <div className="stats">
            <div className="card stat"><span className="muted">Income</span><strong className="pos">{inr(s.income)}</strong></div>
            <div className="card stat"><span className="muted">Expenses</span><strong className="neg">{inr(s.expense)}</strong></div>
            <div className="card stat"><span className="muted">Balance</span><strong className={s.balance >= 0 ? 'pos' : 'neg'}>{inr(s.balance)}</strong></div>
            <div className="card stat"><span className="muted">Savings rate</span><strong>{s.savingsRate}%</strong></div>
          </div>

          <div className="charts">
            <div className="card">
              <h3>Spending by category</h3>
              {s.byCategory.length === 0 ? (
                <p className="muted empty">No expenses this month.</p>
              ) : (
                <ResponsiveContainer width="100%" height={260}>
                  <PieChart>
                    <Pie data={s.byCategory} dataKey="total" nameKey="category" innerRadius={60} outerRadius={95} paddingAngle={2}>
                      {s.byCategory.map((_, i) => <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />)}
                    </Pie>
                    <Tooltip formatter={(v: number) => inr(v)} />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              )}
            </div>
            <div className="card">
              <h3>Income vs expenses (6 months)</h3>
              <ResponsiveContainer width="100%" height={260}>
                <BarChart data={s.trend.map((t) => ({ ...t, label: monthLabel(t.month, true) }))}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="label" />
                  <YAxis tickFormatter={(v: number) => `${Math.round(v / 1000)}k`} width={40} />
                  <Tooltip formatter={(v: number) => inr(v)} />
                  <Legend />
                  <Bar dataKey="income" name="Income" fill="#16a34a" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="expense" name="Expenses" fill="#f97316" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="charts">
            <div className="card stack">
              <div className="row between">
                <h3>Budgets</h3>
                <Link to="/budgets" className="small">Manage →</Link>
              </div>
              {s.budgets.length === 0 && <p className="muted">No budgets set for this month. <Link to="/budgets">Set one</Link></p>}
              {s.budgets.map((b) => (
                <div key={b._id} className="budget">
                  <div className="row between small">
                    <span>{CATEGORY_ICONS[b.category]} {b.category}</span>
                    <span className="muted">{inr(b.spent)} / {inr(b.limit)}</span>
                  </div>
                  <div className="bar"><div className={`fill ${budgetTone(b.percent)}`} style={{ width: `${Math.min(100, b.percent)}%` }} /></div>
                  {b.percent >= 100 && <small className="neg">Over budget by {inr(b.spent - b.limit)}</small>}
                </div>
              ))}
            </div>
            <div className="card stack">
              <div className="row between">
                <h3>Recent transactions</h3>
                <Link to="/transactions" className="small">View all →</Link>
              </div>
              {recent?.items.length === 0 && <p className="muted">No transactions yet.</p>}
              {recent?.items.slice(0, 6).map((t) => (
                <div key={t._id} className="tx-row">
                  <span className="icon">{CATEGORY_ICONS[t.category] || '📦'}</span>
                  <div className="grow">
                    <div>{t.note || t.category}</div>
                    <small className="muted">{t.category} · {new Date(t.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}</small>
                  </div>
                  <strong className={t.type === 'income' ? 'pos' : 'neg'}>{t.type === 'income' ? '+' : '−'}{inr(t.amount)}</strong>
                </div>
              ))}
            </div>
          </div>
        </>
      )}
      {adding && <TransactionModal onClose={() => setAdding(false)} />}
    </div>
  );
}
