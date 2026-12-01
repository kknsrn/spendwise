import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import { currentMonth, shiftMonth } from './utils';

// The selected month is shared by the dashboard, transactions and budgets pages
const monthSlice = createSlice({
  name: 'month',
  initialState: { value: currentMonth() },
  reducers: {
    setMonth(state, action: PayloadAction<string>) {
      state.value = action.payload;
    },
    prevMonth(state) {
      state.value = shiftMonth(state.value, -1);
    },
    nextMonth(state) {
      state.value = shiftMonth(state.value, 1);
    },
  },
});

export const { setMonth, prevMonth, nextMonth } = monthSlice.actions;
export default monthSlice.reducer;
