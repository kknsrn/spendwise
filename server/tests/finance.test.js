import request from 'supertest';
import { setupDB, clearDB, teardownDB } from './setup.js';
import { csvCell, shiftMonth } from '../src/utils/month.js';

let app;
let token;

beforeAll(async () => {
  await setupDB();
  app = (await import('../src/app.js')).default;
});
beforeEach(async () => {
  const res = await request(app).post('/api/auth/register').send({ name: 'User', email: 'u@x.com', password: 'secret123' });
  token = res.body.token;
});
afterEach(clearDB);
afterAll(teardownDB);

const auth = () => ({ Authorization: `Bearer ${token}` });
const add = (body) => request(app).post('/api/transactions').set(auth()).send(body);

describe('month utils', () => {
  it('shifts months across years', () => {
    expect(shiftMonth('2026-01', -1)).toBe('2025-12');
    expect(shiftMonth('2026-12', 1)).toBe('2027-01');
  });
  it('escapes CSV and blocks formula injection', () => {
    expect(csvCell('a,b')).toBe('"a,b"');
    expect(csvCell('=SUM(A1)')).toBe("'=SUM(A1)");
  });
});

describe('Transactions', () => {
  it('validates category against type', async () => {
    const res = await add({ type: 'income', amount: 100, category: 'Food', date: '2026-03-05' });
    expect(res.status).toBe(400);
  });

  it('filters by month and type', async () => {
    await add({ type: 'expense', amount: 500, category: 'Food', date: '2026-03-05' });
    await add({ type: 'expense', amount: 300, category: 'Transport', date: '2026-04-02' });
    await add({ type: 'income', amount: 1000, category: 'Salary', date: '2026-03-01' });
    const march = await request(app).get('/api/transactions?month=2026-03').set(auth());
    expect(march.body.total).toBe(2);
    const exp = await request(app).get('/api/transactions?month=2026-03&type=expense').set(auth());
    expect(exp.body.items[0].category).toBe('Food');
  });

  it('isolates users from each other', async () => {
    const { body } = await add({ type: 'expense', amount: 500, category: 'Food', date: '2026-03-05' });
    const other = await request(app).post('/api/auth/register').send({ name: 'Other', email: 'o@x.com', password: 'secret123' });
    const res = await request(app).delete(`/api/transactions/${body._id}`).set('Authorization', `Bearer ${other.body.token}`);
    expect(res.status).toBe(404);
  });

  it('exports CSV', async () => {
    await add({ type: 'expense', amount: 500, category: 'Food', note: 'Lunch, with team', date: '2026-03-05' });
    const res = await request(app).get('/api/transactions/export?month=2026-03').set(auth());
    expect(res.headers['content-type']).toMatch(/text\/csv/);
    expect(res.text).toContain('"Lunch, with team"');
  });
});

describe('Analytics & budgets', () => {
  it('summarises a month with budget progress and 6-month trend', async () => {
    await add({ type: 'income', amount: 50000, category: 'Salary', date: '2026-03-01' });
    await add({ type: 'expense', amount: 3000, category: 'Food', date: '2026-03-05' });
    await add({ type: 'expense', amount: 1000, category: 'Food', date: '2026-03-06' });
    await add({ type: 'expense', amount: 2000, category: 'Rent', date: '2026-02-06' });
    await request(app).post('/api/budgets').set(auth()).send({ category: 'Food', month: '2026-03', limit: 5000 });

    const { body } = await request(app).get('/api/analytics/summary?month=2026-03').set(auth());
    expect(body.income).toBe(50000);
    expect(body.expense).toBe(4000);
    expect(body.balance).toBe(46000);
    expect(body.savingsRate).toBe(92);
    expect(body.byCategory).toEqual([{ category: 'Food', total: 4000 }]);
    expect(body.budgets[0]).toMatchObject({ category: 'Food', spent: 4000, percent: 80 });
    expect(body.trend).toHaveLength(6);
    expect(body.trend.find((t) => t.month === '2026-02').expense).toBe(2000);
  });

  it('upserts budgets and copies from last month', async () => {
    await request(app).post('/api/budgets').set(auth()).send({ category: 'Food', month: '2026-02', limit: 4000 });
    await request(app).post('/api/budgets').set(auth()).send({ category: 'Food', month: '2026-02', limit: 4500 });
    const feb = await request(app).get('/api/budgets?month=2026-02').set(auth());
    expect(feb.body).toHaveLength(1);
    expect(feb.body[0].limit).toBe(4500);
    const copied = await request(app).post('/api/budgets/copy').set(auth()).send({ month: '2026-03' });
    expect(copied.body[0]).toMatchObject({ category: 'Food', limit: 4500, month: '2026-03' });
  });
});
