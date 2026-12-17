import { createAsyncThunk, createSlice, isRejected, type PayloadAction } from '@reduxjs/toolkit';
import { closeSession, getSession, openSession } from '../api/client';
import type { Account, Credentials } from '../domain/types';

export type Screen = 'store' | 'login' | 'purchases';

export interface SessionState {
  account: Account | null;
  status: 'loading' | 'ready';
  screen: Screen;
  submitting: boolean;
  error: string | null;
}

const initialState: SessionState = {
  account: null,
  status: 'loading',
  screen: 'store',
  submitting: false,
  error: null,
};

export const loadSession = createAsyncThunk('session/load', getSession);
export const login = createAsyncThunk('session/login', (credentials: Credentials) =>
  openSession(credentials),
);
export const logout = createAsyncThunk('session/logout', closeSession);

const sessionSlice = createSlice({
  name: 'session',
  initialState,
  reducers: {
    screenOpened: (state, { payload }: PayloadAction<Screen>) => {
      state.screen = payload;
      state.error = null;
    },
  },
  extraReducers: (builder) =>
    builder
      .addCase(loadSession.fulfilled, (state, { payload }) => {
        state.account = payload;
        state.status = 'ready';
      })
      .addCase(loadSession.rejected, (state) => {
        state.status = 'ready';
      })
      .addCase(login.pending, (state) => {
        state.submitting = true;
        state.error = null;
      })
      .addCase(login.fulfilled, (_state, { payload }) => ({
        ...initialState,
        account: payload,
        status: 'ready',
      }))
      .addCase(login.rejected, (state, { error }) => {
        state.submitting = false;
        state.error = error.message ?? null;
      })
      .addCase(logout.fulfilled, () => ({ ...initialState, status: 'ready' }))
      .addMatcher(isRejected, (state, { error }) => {
        if (error.code !== 'UNAUTHENTICATED') return;
        state.account = null;
        state.error = 'Tu sesión terminó. Ingresa de nuevo para continuar.';
      }),
});

export const { screenOpened } = sessionSlice.actions;

export const sessionReducer = sessionSlice.reducer;
