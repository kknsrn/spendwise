import { useAppDispatch, useAppSelector } from '../app/store';
import { nextMonth, prevMonth } from '../features/finance/monthSlice';
import { currentMonth, monthLabel } from '../features/finance/utils';

export default function MonthPicker() {
  const month = useAppSelector((s) => s.month.value);
  const dispatch = useAppDispatch();
  return (
    <div className="month-picker">
      <button className="btn sm" onClick={() => dispatch(prevMonth())} aria-label="Previous month">‹</button>
      <strong>{monthLabel(month)}</strong>
      <button className="btn sm" onClick={() => dispatch(nextMonth())} disabled={month >= currentMonth()} aria-label="Next month">›</button>
    </div>
  );
}
