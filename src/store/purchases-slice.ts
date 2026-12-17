import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import { getPurchases } from '../api/client';
import type { Purchase } from '../domain/types';

interface PurchasesState {
  items: Purchase[];
  status: 'loading' | 'ready' | 'failed';
}

const initialState: PurchasesState = { items: [], status: 'loading' };

export const loadPurchases = createAsyncThunk('purchases/load', getPurchases);

const purchasesSlice = createSlice({
  name: 'purchases',
  initialState,
  reducers: {},
  extraReducers: (builder) =>
    builder
      .addCase(loadPurchases.pending, () => initialState)
      .addCase(loadPurchases.fulfilled, (_state, { payload }) => ({
        items: payload,
        status: 'ready',
      }))
      .addCase(loadPurchases.rejected, (state) => {
        state.status = 'failed';
      }),
});

export const purchasesReducer = purchasesSlice.reducer;
