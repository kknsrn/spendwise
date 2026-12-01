import mongoose from 'mongoose';

export const CATEGORIES = {
  expense: ['Food', 'Rent', 'Transport', 'Shopping', 'Bills', 'Health', 'Entertainment', 'Education', 'Travel', 'Other'],
  income: ['Salary', 'Freelance', 'Investments', 'Gift', 'Other'],
};

const transactionSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    type: { type: String, enum: ['income', 'expense'], required: true },
    amount: { type: Number, required: true, min: 0.01 },
    category: { type: String, required: true },
    note: { type: String, trim: true, maxlength: 200, default: '' },
    paymentMethod: { type: String, enum: ['cash', 'upi', 'card', 'bank'], default: 'upi' },
    date: { type: Date, required: true },
  },
  { timestamps: true }
);

transactionSchema.index({ user: 1, date: -1 });

export default mongoose.model('Transaction', transactionSchema);
