import { useEffect, useState } from 'react';
import { useAppSelector } from '../app/store';
import { useCategoriesQuery, useDeleteTransactionMutation, useTransactionsQuery, type Transaction } from '../features/finance/financeApi';
import { CATEGORY_ICONS, inr } from '../features/finance/utils';
import MonthPicker from '../components/MonthPicker';
import TransactionModal from '../components/TransactionModal';

export default function TransactionsPage() {
  const month = useAppSelector((s) => s.month.value);
  const token = useAppSelector((s) => s.auth.token);
  const [type, setType] = useState('');
  const [category, setCategory] = useState('');
  const [search, setSearch] = useState('');
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState<Transaction | 'new' | null>(null);
  const { data: cats } = useCategoriesQuery();
  const { data, isFetching } = useTransactionsQuery({ month, type, category, q, page });
  const [remove] = useDeleteTransactionMutation();

  useEffect(() => {
    const t = setTimeout(() => setQ(search), 350);
    return () => clearTimeout(t);
  }, [search]);
  useEffect(() => setPage(1), [month, type, category, q]);

  const allCats = type ? cats?.[type as 'income' | 'expense'] : [...new Set([...(cats?.expense || []), ...(cats?.income || [])])];

  // Authenticated download (a plain <a href> can't send the bearer token)
  async function exportCsv() {
    const params = new URLSearchParams({ month, ...(type && { type }), ...(category && { category }), ...(q && { q }) });
    const res = await fetch(`/api/transactions/export?${params}`, { headers: { Authorization: `Bearer ${token}` } });
    const url = URL.createObjectURL(await res.blob());
    const a = document.createElement('a');
    a.href = url;
    a.download = `spendwise-${month}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="container">
      <div className="page-head">
        <MonthPicker />
        <div className="row">
          <button className="btn" onClick={exportCsv}>⬇ Export CSV</button>
          <button className="btn primary" onClick={() => setEditing('new')}>+ Add</button>
        </div>
      </div>

      <div className="filters card">
        <input placeholder="Search notes…" value={search} onChange={(e) => setSearch(e.target.value)} />
        <select value={type} onChange={(e) => { setType(e.target.value); setCategory(''); }}>
          <option value="">All types</option>
          <option value="expense">Expenses</option>
          <option value="income">Income</option>
        </select>
        <select value={category} onChange={(e) => setCategory(e.target.value)}>
          <option value="">All categories</option>
          {allCats?.map((c) => <option key={c}>{c}</option>)}
        </select>
      </div>

      <div className={`card list ${isFetching ? 'loading' : ''}`}>
        {data?.items.length === 0 && <p className="muted empty">No transactions found.</p>}
        {data?.items.map((t) => (
          <div key={t._id} className="tx-row">
            <span className="icon">{CATEGORY_ICONS[t.category] || '📦'}</span>
            <div className="grow">
              <div>{t.note || t.category}</div>
              <small className="muted">
                {t.category} · {new Date(t.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })} · {t.paymentMethod.toUpperCase()}
              </small>
            </div>
            <strong className={t.type === 'income' ? 'pos' : 'neg'}>{t.type === 'income' ? '+' : '−'}{inr(t.amount)}</strong>
            <div className="row actions">
              <button className="btn sm" onClick={() => setEditing(t)}>Edit</button>
              <button className="btn sm danger" onClick={() => confirm('Delete this transaction?') && remove(t._id)}>Delete</button>
            </div>
          </div>
        ))}
      </div>
      {data && data.pages > 1 && (
        <div className="row pagination">
          <button className="btn sm" disabled={page <= 1} onClick={() => setPage(page - 1)}>← Prev</button>
          <span className="muted">Page {page} of {data.pages} · {data.total} transactions</span>
          <button className="btn sm" disabled={page >= data.pages} onClick={() => setPage(page + 1)}>Next →</button>
        </div>
      )}
      {editing && <TransactionModal tx={editing === 'new' ? undefined : editing} onClose={() => setEditing(null)} />}
    </div>
  );
}
