import { createAsyncThunk, createSlice, type PayloadAction } from '@reduxjs/toolkit';
import {
  createCustomer,
  createTransaction,
  getCheckoutSetup,
  payTransaction,
  syncTransaction,
} from '../api/client';
import type { Account, CheckoutSetup, Details, TokenizedCard, Transaction } from '../domain/types';
import { loadSession, login, logout } from './session-slice';

export type Step = 'product' | 'details' | 'summary' | 'result';

export interface CheckoutState {
  accountId: string | null;
  step: Step;
  productId: string | null;
  quantity: number;
  details: Details;
  card: TokenizedCard | null;
  idempotencyKey: string | null;
  customerId: string | null;
  transaction: Transaction | null;
  setup: CheckoutSetup | null;
  paying: boolean;
  error: string | null;
}

export const initialCheckout: CheckoutState = {
  accountId: null,
  step: 'product',
  productId: null,
  quantity: 1,
  details: {
    fullName: '',
    email: '',
    phone: '',
    addressLine: '',
    city: '',
    region: '',
    postalCode: '',
    notes: '',
  },
  card: null,
  idempotencyKey: null,
  customerId: null,
  transaction: null,
  setup: null,
  paying: false,
  error: null,
};

interface ThunkConfig {
  state: { checkout: CheckoutState };
}

export const loadSetup = createAsyncThunk('checkout/loadSetup', getCheckoutSetup);

export const pay = createAsyncThunk<Transaction, void, ThunkConfig>(
  'checkout/pay',
  async (_argument, { getState, dispatch }) => {
    const { details, card, productId, quantity, idempotencyKey, ...state } = getState().checkout;
    if (!card || !productId || !idempotencyKey) throw new Error('Completa los datos de pago');

    const { fullName, email, phone, ...delivery } = details;
    const customerId =
      state.customerId ?? (await createCustomer({ fullName, email, phone }, idempotencyKey)).id;
    dispatch(customerRegistered(customerId));

    const transaction =
      state.transaction ??
      (await createTransaction({ idempotencyKey, productId, customerId, quantity, delivery }));
    dispatch(transactionCreated(transaction));

    return payTransaction(transaction.id, card, await getCheckoutSetup());
  },
  { condition: (_argument, { getState }) => !getState().checkout.paying },
);

export const refreshTransaction = createAsyncThunk('checkout/refreshTransaction', syncTransaction);

const forgetPurchase = {
  card: null,
  idempotencyKey: null,
  customerId: null,
  transaction: null,
  error: null,
} satisfies Partial<CheckoutState>;

const showTransaction = (state: CheckoutState, transaction: Transaction): void => {
  state.transaction = transaction;
  if (transaction.paymentStarted) state.step = 'result';
};

const assignAccount = (state: CheckoutState, account: Account | null): CheckoutState => {
  if (!account || state.accountId === account.id) return state;
  const isFromAnother = state.accountId !== null;
  return {
    ...(isFromAnother ? { ...initialCheckout, productId: state.productId } : state),
    accountId: account.id,
    setup: null,
  };
};

const checkoutSlice = createSlice({
  name: 'checkout',
  initialState: initialCheckout,
  reducers: {
    productSelected: (state, { payload }: PayloadAction<string>) => {
      state.productId = payload;
      state.quantity = 1;
    },
    quantityChanged: (state, { payload }: PayloadAction<number>) => {
      state.quantity = payload;
    },
    checkoutOpened: (state, { payload }: PayloadAction<string>) => {
      Object.assign(state, forgetPurchase, { step: 'details', productId: payload });
    },
    checkoutClosed: (state) => {
      state.step = 'product';
    },
    detailsChanged: (state, { payload }: PayloadAction<Partial<Details>>) => {
      Object.assign(state.details, payload);
    },
    cardConfirmed: {
      prepare: (card: TokenizedCard) => ({
        payload: { card, idempotencyKey: crypto.randomUUID() },
      }),
      reducer: (
        state,
        { payload }: PayloadAction<{ card: TokenizedCard; idempotencyKey: string }>,
      ) => {
        Object.assign(state, forgetPurchase, payload, { step: 'summary' });
      },
    },
    detailsReopened: (state) => {
      Object.assign(state, forgetPurchase, { step: 'details' });
    },
    customerRegistered: (state, { payload }: PayloadAction<string>) => {
      state.customerId = payload;
    },
    transactionCreated: (state, { payload }: PayloadAction<Transaction>) => {
      state.transaction = payload;
    },
    checkoutFinished: ({ accountId, productId }) => ({
      ...initialCheckout,
      accountId,
      productId,
    }),
  },
  extraReducers: (builder) =>
    builder
      .addCase(loadSession.fulfilled, (state, { payload }) => assignAccount(state, payload))
      .addCase(login.fulfilled, (state, { payload }) => assignAccount(state, payload))
      .addCase(logout.fulfilled, ({ productId }) => ({ ...initialCheckout, productId }))
      .addCase(loadSetup.pending, (state) => {
        state.error = null;
      })
      .addCase(loadSetup.fulfilled, (state, { payload }) => {
        state.setup = payload;
      })
      .addCase(loadSetup.rejected, (state, { error }) => {
        state.error = error.message ?? null;
      })
      .addCase(pay.pending, (state) => {
        state.paying = true;
        state.error = null;
      })
      .addCase(pay.fulfilled, (state, { payload }) => {
        state.paying = false;
        showTransaction(state, payload);
      })
      .addCase(pay.rejected, (state, { error }) => {
        state.paying = false;
        state.error = error.message ?? null;
      })
      .addCase(refreshTransaction.fulfilled, (state, { payload }) => {
        if (state.transaction?.id === payload.id) showTransaction(state, payload);
      }),
});

export const {
  productSelected,
  quantityChanged,
  checkoutOpened,
  checkoutClosed,
  detailsChanged,
  cardConfirmed,
  detailsReopened,
  customerRegistered,
  transactionCreated,
  checkoutFinished,
} = checkoutSlice.actions;

export const checkoutReducer = checkoutSlice.reducer;
