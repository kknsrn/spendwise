import { budgetTone, inr, shiftMonth } from './utils';

describe('finance utils', () => {
  it('formats INR with Indian grouping', () => {
    expect(inr(123456)).toBe('₹1,23,456');
  });
  it('shifts months across year boundaries', () => {
    expect(shiftMonth('2026-01', -1)).toBe('2025-12');
    expect(shiftMonth('2026-12', 1)).toBe('2027-01');
  });
  it('classifies budget usage', () => {
    expect(budgetTone(50)).toBe('ok');
    expect(budgetTone(85)).toBe('warn');
    expect(budgetTone(120)).toBe('over');
  });
});
