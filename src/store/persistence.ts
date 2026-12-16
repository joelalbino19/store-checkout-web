import { initialCheckout, type CheckoutState } from './checkout-slice';

const STORAGE_KEY = 'store-checkout';
const MAX_AGE_MS = 30 * 60 * 1000;

interface Snapshot {
  savedAt: number;
  checkout: Omit<CheckoutState, 'setup' | 'paying' | 'error'>;
}

export const saveCheckout = (state: CheckoutState): void => {
  const { setup, paying, error, ...checkout } = state;
  const snapshot: Snapshot = { savedAt: Date.now(), checkout };
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(snapshot));
  } catch {
    return;
  }
};

export const restoreCheckout = (): CheckoutState => {
  try {
    const snapshot = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '') as Snapshot;
    if (Date.now() - snapshot.savedAt > MAX_AGE_MS) throw new Error('expired');
    return { ...initialCheckout, ...snapshot.checkout };
  } catch {
    localStorage.removeItem(STORAGE_KEY);
    return initialCheckout;
  }
};
