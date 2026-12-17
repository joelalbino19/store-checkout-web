import { useEffect } from 'react';
import { LoginScreen } from './screens/LoginScreen';
import { ProductScreen } from './screens/ProductScreen';
import { PurchasesScreen } from './screens/PurchasesScreen';
import { ResultScreen } from './screens/ResultScreen';
import { refreshTransaction } from './store/checkout-slice';
import { loadProducts } from './store/products-slice';
import { loadSession } from './store/session-slice';
import { useAppDispatch, useAppSelector } from './store/store';

export const App = () => {
  const dispatch = useAppDispatch();
  const { account, status, screen } = useAppSelector(({ session }) => session);
  const step = useAppSelector(({ checkout }) => checkout.step);
  const transactionId = useAppSelector(({ checkout }) => checkout.transaction?.id);
  const isPending = useAppSelector(({ checkout }) => checkout.transaction?.status === 'PENDING');
  const isPaying = useAppSelector(({ checkout }) => checkout.paying);
  const isSignedIn = account !== null;

  useEffect(() => {
    void dispatch(loadSession());
    void dispatch(loadProducts());
  }, [dispatch]);

  useEffect(() => {
    if (!isSignedIn || !transactionId || !isPending || isPaying) return;
    const refresh = () => void dispatch(refreshTransaction(transactionId));
    refresh();
    if (step !== 'result') return;
    const timer = setInterval(refresh, 2500);
    return () => clearInterval(timer);
  }, [dispatch, isSignedIn, transactionId, isPending, isPaying, step]);

  if (step === 'product' && screen === 'store') return <ProductScreen />;
  if (status === 'loading') {
    return (
      <p role="status" className="grid min-h-dvh animate-pulse place-items-center text-muted">
        Recuperando tu compra…
      </p>
    );
  }
  if (!account) return <LoginScreen />;
  if (step === 'result') return <ResultScreen />;
  if (screen === 'purchases') return <PurchasesScreen account={account} />;
  return <ProductScreen />;
};
