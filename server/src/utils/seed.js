import User from '../models/User.js';
import Transaction from '../models/Transaction.js';
import Budget from '../models/Budget.js';
import { currentMonth, shiftMonth } from './month.js';

const EXPENSES = [
  ['Rent', 18000, 'Monthly rent', 'bank', 1],
  ['Bills', 1450, 'Electricity bill', 'upi', 5],
  ['Bills', 699, 'Broadband', 'upi', 6],
  ['Food', 2350, 'Groceries - weekly', 'upi', 3],
  ['Food', 2100, 'Groceries - weekly', 'upi', 10],
  ['Food', 840, 'Dinner with friends', 'card', 13],
  ['Food', 2260, 'Groceries - weekly', 'upi', 17],
  ['Transport', 1200, 'Metro card recharge', 'upi', 2],
  ['Transport', 650, 'Cab to airport', 'upi', 20],
  ['Shopping', 2999, 'Running shoes', 'card', 14],
  ['Entertainment', 649, 'OTT subscription', 'card', 8],
  ['Entertainment', 900, 'Movie night', 'upi', 22],
  ['Health', 1200, 'Gym membership', 'upi', 4],
  ['Education', 1499, 'Online course', 'card', 11],
];

// Demo account with three months of realistic data
export async function seed() {
  if (await User.exists({ email: 'demo@spendwise.dev' })) return;
  const user = await User.create({ name: 'Demo User', email: 'demo@spendwise.dev', password: 'demo1234' });
  const now = new Date();
  const txs = [];
  for (let back = 2; back >= 0; back--) {
    const month = shiftMonth(currentMonth(), -back);
    const [y, m] = month.split('-').map(Number);
    const maxDay = back === 0 ? now.getUTCDate() : 28;
    const at = (day) => new Date(Date.UTC(y, m - 1, Math.min(day, maxDay), 10));
    const jitter = (n) => Math.round(n * (0.85 + Math.random() * 0.3));
    txs.push({ user: user._id, type: 'income', category: 'Salary', amount: 85000, note: 'Monthly salary', paymentMethod: 'bank', date: at(1) });
    if (back !== 1 && maxDay >= 15) txs.push({ user: user._id, type: 'income', category: 'Freelance', amount: jitter(12000), note: 'Freelance React project', paymentMethod: 'bank', date: at(15) });
    EXPENSES.forEach(([category, amount, note, paymentMethod, day]) => {
      if (day <= maxDay) txs.push({ user: user._id, type: 'expense', category, amount: category === 'Rent' ? amount : jitter(amount), note, paymentMethod, date: at(day) });
    });
    ['Food', 'Shopping', 'Entertainment', 'Transport'].forEach((category, i) =>
      txs.push({ user: user._id, category, month, limit: [8000, 3000, 1500, 2500][i] })
    );
  }
  await Transaction.insertMany(txs.filter((t) => t.type));
  await Budget.insertMany(txs.filter((t) => t.limit));
  console.log('Seeded SpendWise demo data');
}
