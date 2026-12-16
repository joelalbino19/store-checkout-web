import { useEffect } from 'react';
import { ProductScreen } from './screens/ProductScreen';
import { ResultScreen } from './screens/ResultScreen';
import { SummaryScreen } from './screens/SummaryScreen';
import { refreshTransaction } from './store/checkout-slice';
import { loadProducts } from './store/products-slice';
import { useAppDispatch, useAppSelector } from './store/store';

export const App = () => {
  const dispatch = useAppDispatch();
  const step = useAppSelector(({ checkout }) => checkout.step);
  const transactionId = useAppSelector(({ checkout }) => checkout.transaction?.id);
  const isPending = useAppSelector(({ checkout }) => checkout.transaction?.status === 'PENDING');
  const isPaying = useAppSelector(({ checkout }) => checkout.paying);

  useEffect(() => {
    void dispatch(loadProducts());
  }, [dispatch]);

  useEffect(() => {
    if (!transactionId || !isPending || isPaying) return;
    const refresh = () => void dispatch(refreshTransaction(transactionId));
    refresh();
    if (step !== 'result') return;
    const timer = setInterval(refresh, 2500);
    return () => clearInterval(timer);
  }, [dispatch, transactionId, isPending, isPaying, step]);

  if (step === 'summary') return <SummaryScreen />;
  if (step === 'result') return <ResultScreen />;
  return <ProductScreen />;
};
