import { useState, type FormEvent } from 'react';
import { useCategoriesQuery, useSaveTransactionMutation, type Transaction, type TxInput, type TxType } from '../features/finance/financeApi';
import { CATEGORY_ICONS } from '../features/finance/utils';
import { errorMessage } from '../app/api';

const today = () => new Date().toISOString().slice(0, 10);

export default function TransactionModal({ tx, onClose }: { tx?: Transaction; onClose: () => void }) {
  const { data: cats } = useCategoriesQuery();
  const [form, setForm] = useState<TxInput>(
    tx
      ? { ...tx, date: tx.date.slice(0, 10) }
      : { type: 'expense', amount: 0, category: 'Food', note: '', paymentMethod: 'upi', date: today() }
  );
  const [error, setError] = useState('');
  const [save, { isLoading }] = useSaveTransactionMutation();

  function setType(type: TxType) {
    setForm({ ...form, type, category: cats?.[type][0] || '' });
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError('');
    try {
      await save({ id: tx?._id, body: form }).unwrap();
      onClose();
    } catch (err) {
      setError(errorMessage(err));
    }
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <form className="card modal stack" onClick={(e) => e.stopPropagation()} onSubmit={submit}>
        <h2>{tx ? 'Edit transaction' : 'Add transaction'}</h2>
        <div className="type-toggle">
          {(['expense', 'income'] as const).map((t) => (
            <button type="button" key={t} className={`btn ${form.type === t ? `active ${t}` : ''}`} onClick={() => setType(t)}>
              {t === 'expense' ? '− Expense' : '+ Income'}
            </button>
          ))}
        </div>
        <label>
          Amount (₹)
          <input type="number" min={1} step="0.01" value={form.amount || ''} onChange={(e) => setForm({ ...form, amount: Number(e.target.value) })} required autoFocus />
        </label>
        <div className="cat-grid">
          {cats?.[form.type].map((c) => (
            <button type="button" key={c} className={`cat ${form.category === c ? 'active' : ''}`} onClick={() => setForm({ ...form, category: c })}>
              <span>{CATEGORY_ICONS[c] || '📦'}</span>
              {c}
            </button>
          ))}
        </div>
        <div className="two">
          <label>
            Date
            <input type="date" value={form.date} max={today()} onChange={(e) => setForm({ ...form, date: e.target.value })} required />
          </label>
          <label>
            Paid via
            <select value={form.paymentMethod} onChange={(e) => setForm({ ...form, paymentMethod: e.target.value as TxInput['paymentMethod'] })}>
              <option value="upi">UPI</option>
              <option value="card">Card</option>
              <option value="cash">Cash</option>
              <option value="bank">Bank transfer</option>
            </select>
          </label>
        </div>
        <label>
          Note
          <input value={form.note} maxLength={200} onChange={(e) => setForm({ ...form, note: e.target.value })} placeholder="e.g. Groceries at Reliance Fresh" />
        </label>
        {error && <p className="error">{error}</p>}
        <div className="row">
          <button className="btn primary" disabled={isLoading}>{tx ? 'Save changes' : 'Add'}</button>
          <button type="button" className="btn" onClick={onClose}>Cancel</button>
        </div>
      </form>
    </div>
  );
}
