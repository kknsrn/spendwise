import { api } from '../../app/api';

export type TxType = 'income' | 'expense';
export type PaymentMethod = 'cash' | 'upi' | 'card' | 'bank';

export interface Transaction {
  _id: string;
  type: TxType;
  amount: number;
  category: string;
  note: string;
  paymentMethod: PaymentMethod;
  date: string;
}

export type TxInput = Omit<Transaction, '_id'>;

export interface Budget {
  _id: string;
  category: string;
  month: string;
  limit: number;
}

export interface Summary {
  month: string;
  income: number;
  expense: number;
  balance: number;
  savingsRate: number;
  byCategory: { category: string; total: number }[];
  daily: { day: number; total: number }[];
  trend: { month: string; income: number; expense: number }[];
  budgets: { _id: string; category: string; limit: number; spent: number; percent: number }[];
}

export interface TxFilters {
  month?: string;
  type?: string;
  category?: string;
  q?: string;
  page?: number;
}

export const financeApi = api.injectEndpoints({
  endpoints: (b) => ({
    categories: b.query<Record<TxType, string[]>, void>({ query: () => '/categories' }),
    transactions: b.query<{ items: Transaction[]; page: number; pages: number; total: number }, TxFilters>({
      query: (params) => ({ url: '/transactions', params }),
      providesTags: ['Transaction'],
    }),
    saveTransaction: b.mutation<Transaction, { id?: string; body: TxInput }>({
      query: ({ id, body }) => ({ url: id ? `/transactions/${id}` : '/transactions', method: id ? 'PUT' : 'POST', body }),
      invalidatesTags: ['Transaction', 'Summary'],
    }),
    deleteTransaction: b.mutation<void, string>({
      query: (id) => ({ url: `/transactions/${id}`, method: 'DELETE' }),
      invalidatesTags: ['Transaction', 'Summary'],
    }),
    summary: b.query<Summary, string>({
      query: (month) => ({ url: '/analytics/summary', params: { month } }),
      providesTags: ['Summary'],
    }),
    budgets: b.query<Budget[], string>({
      query: (month) => ({ url: '/budgets', params: { month } }),
      providesTags: ['Budget'],
    }),
    saveBudget: b.mutation<Budget, { category: string; month: string; limit: number }>({
      query: (body) => ({ url: '/budgets', method: 'POST', body }),
      invalidatesTags: ['Budget', 'Summary'],
    }),
    deleteBudget: b.mutation<void, string>({
      query: (id) => ({ url: `/budgets/${id}`, method: 'DELETE' }),
      invalidatesTags: ['Budget', 'Summary'],
    }),
    copyBudgets: b.mutation<Budget[], string>({
      query: (month) => ({ url: '/budgets/copy', method: 'POST', body: { month } }),
      invalidatesTags: ['Budget', 'Summary'],
    }),
  }),
});

export const {
  useCategoriesQuery,
  useTransactionsQuery,
  useSaveTransactionMutation,
  useDeleteTransactionMutation,
  useSummaryQuery,
  useBudgetsQuery,
  useSaveBudgetMutation,
  useDeleteBudgetMutation,
  useCopyBudgetsMutation,
} = financeApi;
