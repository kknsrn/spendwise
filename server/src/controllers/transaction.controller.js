import { z } from 'zod';
import Transaction, { CATEGORIES } from '../models/Transaction.js';
import { ApiError, asyncHandler } from '../middleware/error.js';
import { csvCell, monthRange } from '../utils/month.js';

export const transactionSchema = z
  .object({
    type: z.enum(['income', 'expense']),
    amount: z.coerce.number().positive().max(1e9),
    category: z.string(),
    note: z.string().max(200).optional().default(''),
    paymentMethod: z.enum(['cash', 'upi', 'card', 'bank']).default('upi'),
    date: z.coerce.date(),
  })
  .refine((t) => CATEGORIES[t.type].includes(t.category), { message: 'Invalid category for this type', path: ['category'] });

const monthParam = z.string().regex(/^\d{4}-\d{2}$/);

function buildFilter(req) {
  const filter = { user: req.user._id };
  const { month, type, category, q } = req.query;
  if (month && monthParam.safeParse(month).success) {
    const { start, end } = monthRange(month);
    filter.date = { $gte: start, $lt: end };
  }
  if (type === 'income' || type === 'expense') filter.type = type;
  if (category) filter.category = category;
  if (q) filter.note = new RegExp(String(q).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
  return filter;
}

export const categories = (_req, res) => res.json(CATEGORIES);

export const list = asyncHandler(async (req, res) => {
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(100, Number(req.query.limit) || 20);
  const filter = buildFilter(req);
  const [items, total] = await Promise.all([
    Transaction.find(filter).sort({ date: -1, createdAt: -1 }).skip((page - 1) * limit).limit(limit),
    Transaction.countDocuments(filter),
  ]);
  res.json({ items, page, pages: Math.ceil(total / limit) || 1, total });
});

export const create = asyncHandler(async (req, res) => {
  res.status(201).json(await Transaction.create({ ...req.body, user: req.user._id }));
});

export const update = asyncHandler(async (req, res) => {
  const tx = await Transaction.findOneAndUpdate({ _id: req.params.id, user: req.user._id }, req.body, {
    new: true,
    runValidators: true,
  });
  if (!tx) throw new ApiError(404, 'Transaction not found');
  res.json(tx);
});

export const remove = asyncHandler(async (req, res) => {
  const tx = await Transaction.findOneAndDelete({ _id: req.params.id, user: req.user._id });
  if (!tx) throw new ApiError(404, 'Transaction not found');
  res.json({ message: 'Deleted' });
});

export const exportCsv = asyncHandler(async (req, res) => {
  const items = await Transaction.find(buildFilter(req)).sort({ date: -1 }).lean();
  const header = ['Date', 'Type', 'Category', 'Amount', 'Payment Method', 'Note'];
  const rows = items.map((t) =>
    [t.date.toISOString().slice(0, 10), t.type, t.category, t.amount, t.paymentMethod, t.note].map(csvCell).join(',')
  );
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="spendwise-${req.query.month || 'all'}.csv"`);
  res.send([header.join(','), ...rows].join('\n'));
});
