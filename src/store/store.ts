import { combineReducers, configureStore } from '@reduxjs/toolkit';
import { useDispatch, useSelector } from 'react-redux';
import { checkoutReducer } from './checkout-slice';
import { restoreCheckout, saveCheckout } from './persistence';
import { productsReducer } from './products-slice';
import { purchasesReducer } from './purchases-slice';
import { sessionReducer } from './session-slice';

const reducer = combineReducers({
  session: sessionReducer,
  products: productsReducer,
  purchases: purchasesReducer,
  checkout: checkoutReducer,
});

export const createStore = () => {
  const store = configureStore({ reducer, preloadedState: { checkout: restoreCheckout() } });
  let saved = store.getState().checkout;
  store.subscribe(() => {
    const { checkout } = store.getState();
    if (checkout === saved) return;
    saved = checkout;
    saveCheckout(checkout);
  });
  return store;
};

export type AppStore = ReturnType<typeof createStore>;
export type RootState = ReturnType<typeof reducer>;

export const useAppDispatch = useDispatch.withTypes<AppStore['dispatch']>();
export const useAppSelector = useSelector.withTypes<RootState>();

export const selectProducts = ({ products }: RootState) => products.items;

export const selectProduct = ({ products, checkout }: RootState) =>
  products.items.find(({ id }) => id === checkout.productId) ?? products.items[0];
