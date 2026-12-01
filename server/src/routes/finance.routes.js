import { Router } from 'express';
import * as tx from '../controllers/transaction.controller.js';
import * as an from '../controllers/analytics.controller.js';
import { protect } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';

const router = Router();

router.get('/categories', tx.categories);

router.use(protect);
router.get('/transactions', tx.list);
router.get('/transactions/export', tx.exportCsv);
router.post('/transactions', validate(tx.transactionSchema), tx.create);
router.put('/transactions/:id', validate(tx.transactionSchema), tx.update);
router.delete('/transactions/:id', tx.remove);

router.get('/analytics/summary', an.summary);

router.get('/budgets', an.listBudgets);
router.post('/budgets', validate(an.budgetSchema), an.saveBudget);
router.post('/budgets/copy', an.copyBudgets);
router.delete('/budgets/:id', an.deleteBudget);

export default router;
