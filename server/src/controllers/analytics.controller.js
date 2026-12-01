import { z } from 'zod';
import Transaction, { CATEGORIES } from '../models/Transaction.js';
import Budget from '../models/Budget.js';
import { asyncHandler } from '../middleware/error.js';
import { currentMonth, monthRange, shiftMonth } from '../utils/month.js';

const monthSchema = z.string().regex(/^\d{4}-\d{2}$/);

export const budgetSchema = z.object({
  category: z.enum(CATEGORIES.expense),
  month: monthSchema,
  limit: z.coerce.number().positive().max(1e9),
});

// GET /api/analytics/summary?month=YYYY-MM
export const summary = asyncHandler(async (req, res) => {
  const month = monthSchema.safeParse(req.query.month).success ? req.query.month : currentMonth();
  const { start, end } = monthRange(month);
  const user = req.user._id;

  const [totals, byCategory, daily, trend, budgets] = await Promise.all([
    Transaction.aggregate([
      { $match: { user, date: { $gte: start, $lt: end } } },
      { $group: { _id: '$type', total: { $sum: '$amount' }, count: { $sum: 1 } } },
    ]),
    Transaction.aggregate([
      { $match: { user, type: 'expense', date: { $gte: start, $lt: end } } },
      { $group: { _id: '$category', total: { $sum: '$amount' } } },
      { $sort: { total: -1 } },
    ]),
    Transaction.aggregate([
      { $match: { user, type: 'expense', date: { $gte: start, $lt: end } } },
      { $group: { _id: { $dayOfMonth: '$date' }, total: { $sum: '$amount' } } },
      { $sort: { _id: 1 } },
    ]),
    // Last 6 months income vs expense
    Transaction.aggregate([
      { $match: { user, date: { $gte: monthRange(shiftMonth(month, -5)).start, $lt: end } } },
      {
        $group: {
          _id: { month: { $dateToString: { format: '%Y-%m', date: '$date' } }, type: '$type' },
          total: { $sum: '$amount' },
        },
      },
    ]),
    Budget.find({ user, month }).lean(),
  ]);

  const income = totals.find((t) => t._id === 'income')?.total || 0;
  const expense = totals.find((t) => t._id === 'expense')?.total || 0;

  const months = Array.from({ length: 6 }, (_, i) => shiftMonth(month, i - 5));
  const trendData = months.map((m) => ({
    month: m,
    income: trend.find((t) => t._id.month === m && t._id.type === 'income')?.total || 0,
    expense: trend.find((t) => t._id.month === m && t._id.type === 'expense')?.total || 0,
  }));

  const spentBy = Object.fromEntries(byCategory.map((c) => [c._id, c.total]));
  const budgetStatus = budgets.map((b) => ({
    _id: b._id,
    category: b.category,
    limit: b.limit,
    spent: spentBy[b.category] || 0,
    percent: Math.round(((spentBy[b.category] || 0) / b.limit) * 100),
  }));

  res.json({
    month,
    income,
    expense,
    balance: income - expense,
    savingsRate: income ? Math.round(((income - expense) / income) * 100) : 0,
    byCategory: byCategory.map((c) => ({ category: c._id, total: c.total })),
    daily: daily.map((d) => ({ day: d._id, total: d.total })),
    trend: trendData,
    budgets: budgetStatus,
  });
});

export const listBudgets = asyncHandler(async (req, res) => {
  const month = monthSchema.safeParse(req.query.month).success ? req.query.month : currentMonth();
  res.json(await Budget.find({ user: req.user._id, month }).sort({ category: 1 }));
});

// Upsert: one budget per category per month
export const saveBudget = asyncHandler(async (req, res) => {
  const { category, month, limit } = req.body;
  const budget = await Budget.findOneAndUpdate(
    { user: req.user._id, category, month },
    { limit },
    { new: true, upsert: true, setDefaultsOnInsert: true }
  );
  res.json(budget);
});

export const deleteBudget = asyncHandler(async (req, res) => {
  await Budget.deleteOne({ _id: req.params.id, user: req.user._id });
  res.json({ message: 'Deleted' });
});

// Copy last month's budgets into this month (skips categories already set)
export const copyBudgets = asyncHandler(async (req, res) => {
  const month = monthSchema.parse(req.body.month);
  const prev = await Budget.find({ user: req.user._id, month: shiftMonth(month, -1) }).lean();
  const ops = prev.map((b) => ({
    updateOne: {
      filter: { user: req.user._id, category: b.category, month },
      update: { $setOnInsert: { limit: b.limit } },
      upsert: true,
    },
  }));
  if (ops.length) await Budget.bulkWrite(ops);
  res.json(await Budget.find({ user: req.user._id, month }));
});
