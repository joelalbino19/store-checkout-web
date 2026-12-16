import { useCallback } from 'react';
import { AmountList } from '../components/AmountList';
import { Button } from '../components/Button';
import { Logo } from '../components/Logo';
import type { TransactionStatus } from '../domain/types';
import { useCountdown } from '../hooks/use-countdown';
import { useScreenFocus } from '../hooks/use-screen-focus';
import { checkoutFinished, detailsReopened } from '../store/checkout-slice';
import { loadProducts } from '../store/products-slice';
import { useAppDispatch, useAppSelector } from '../store/store';

const REDIRECT_SECONDS = 20;
const FAILED = {
  tone: '#b3261e',
  mark: 'M11 11l14 14M25 11L11 25',
  title: 'No pudimos completar el pago',
  text: 'No se realizó ningún cobro. Puedes intentar con otra tarjeta.',
};

const VIEWS: Record<TransactionStatus, typeof FAILED> = {
  PENDING: {
    tone: '#17171c',
    mark: 'M18 9v9l6 4',
    title: 'Estamos confirmando tu pago',
    text: 'Suele tardar unos segundos. Si recargas la página, retomamos desde aquí.',
  },
  APPROVED: {
    tone: '#1b7a4b',
    mark: 'M9 19l6 6 12-13',
    title: 'Pago aprobado',
    text: 'Ya asignamos tu producto y preparamos la entrega.',
  },
  DECLINED: { ...FAILED, title: 'Tu tarjeta fue rechazada' },
  VOIDED: { ...FAILED, title: 'El pago fue anulado' },
  ERROR: FAILED,
};

export const ResultScreen = () => {
  const dispatch = useAppDispatch();
  const heading = useScreenFocus();
  const transaction = useAppSelector(({ checkout }) => checkout.transaction);
  const status = transaction?.status ?? 'PENDING';
  const view = VIEWS[status];

  const finish = useCallback(() => {
    dispatch(checkoutFinished());
    void dispatch(loadProducts());
  }, [dispatch]);
  const remaining = useCountdown(REDIRECT_SECONDS, status === 'APPROVED', finish);

  return (
    <div className="min-h-dvh px-5 pb-8">
      <main className="mx-auto max-w-xl">
        <header className="flex h-16 items-center lg:h-24">
          <Logo />
        </header>
        <div role="status" className="pt-4 pb-8">
          <svg
            key={status}
            viewBox="0 0 36 36"
            aria-hidden="true"
            className={`size-16 animate-rise rounded-full stroke-white stroke-3 ${status === 'PENDING' ? 'motion-safe:animate-pulse' : ''}`}
            style={{ backgroundColor: view.tone }}
            fill="none"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d={view.mark} />
          </svg>
          <h1
            ref={heading}
            tabIndex={-1}
            className="mt-6 text-4xl leading-tight font-bold tracking-tight sm:text-5xl"
          >
            {view.title}
          </h1>
          <p className="mt-3 max-w-md text-pretty text-ink/75">{view.text}</p>
        </div>

        {transaction && (
          <section
            className="rounded-2xl border border-line p-5 sm:p-7"
            aria-label="Detalle de la compra"
          >
            <p className="font-semibold">
              {transaction.quantity} × {transaction.product.name}
            </p>
            <p className="text-sm text-muted">
              Color {transaction.product.color.name.toLowerCase()}
            </p>
            {transaction.card.lastFour && (
              <p className="text-sm text-muted">
                {transaction.card.brand} terminada en {transaction.card.lastFour}
              </p>
            )}
            <div className="mt-4">
              <AmountList
                product={transaction.amounts.productInCents}
                baseFee={transaction.amounts.baseFeeInCents}
                deliveryFee={transaction.amounts.deliveryFeeInCents}
              />
            </div>
            <p className="mt-5 text-xs text-muted">
              Transacción
              <span className="block wrap-anywhere text-ink">{transaction.id}</span>
            </p>
          </section>
        )}

        {status !== 'PENDING' && (
          <div className="mt-5 grid gap-3">
            {status !== 'APPROVED' && (
              <Button onClick={() => dispatch(detailsReopened())}>Intentar con otra tarjeta</Button>
            )}
            <Button variant={status === 'APPROVED' ? 'primary' : 'secondary'} onClick={finish}>
              Volver a la tienda
            </Button>
            {status === 'APPROVED' && (
              <p className="text-center text-sm text-ink/75">
                Volverás automáticamente en {remaining} s
              </p>
            )}
          </div>
        )}
      </main>
    </div>
  );
};
