import { checkoutOpened, detailsChanged, initialCheckout, pay } from '../src/store/checkout-slice';
import { restoreCheckout, saveCheckout } from '../src/store/persistence';
import { createStore } from '../src/store/store';
import { setup } from './fake-api';

const MINUTE_MS = 60_000;

describe('persistence', () => {
  it('recovers the progress without transient data', () => {
    const progress = { ...initialCheckout, step: 'summary' as const, quantity: 2 };
    saveCheckout({ ...progress, setup, paying: true, error: 'Falló' });

    expect(restoreCheckout()).toEqual(progress);
  });

  it('discards expired or damaged progress', () => {
    saveCheckout({ ...initialCheckout, quantity: 2 });
    const now = jest.spyOn(Date, 'now').mockReturnValue(Date.now() + 31 * MINUTE_MS);
    expect(restoreCheckout()).toEqual(initialCheckout);
    now.mockRestore();
    expect(localStorage).toHaveLength(0);

    localStorage.setItem('store-checkout', '{');
    expect(restoreCheckout()).toEqual(initialCheckout);
  });

  it('keeps working when the storage is blocked', () => {
    const blocked = jest.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('bloqueado');
    });

    expect(() => saveCheckout(initialCheckout)).not.toThrow();
    blocked.mockRestore();
  });
});

describe('store', () => {
  it('restores the last saved progress', () => {
    const store = createStore();
    store.dispatch(checkoutOpened('product-1'));
    store.dispatch(detailsChanged({ city: 'Cali' }));

    expect(createStore().getState().checkout).toMatchObject({
      step: 'details',
      productId: 'product-1',
      details: { city: 'Cali' },
    });
  });

  it('does not pay without a confirmed card', async () => {
    const store = createStore();
    await store.dispatch(pay());

    expect(store.getState().checkout).toMatchObject({
      paying: false,
      error: 'Completa los datos de pago',
    });
  });
});
