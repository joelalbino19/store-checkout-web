import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import { getProducts } from '../api/client';
import type { Product } from '../domain/types';

interface ProductsState {
  items: Product[];
  status: 'loading' | 'ready' | 'failed';
}

const initialState: ProductsState = { items: [], status: 'loading' };

export const loadProducts = createAsyncThunk('products/load', getProducts);

const productsSlice = createSlice({
  name: 'products',
  initialState,
  reducers: {},
  extraReducers: (builder) =>
    builder
      .addCase(loadProducts.pending, (state) => {
        state.status = 'loading';
      })
      .addCase(loadProducts.fulfilled, (_state, { payload }) => ({
        items: payload,
        status: 'ready',
      }))
      .addCase(loadProducts.rejected, (state) => {
        state.status = 'failed';
      }),
});

export const productsReducer = productsSlice.reducer;
