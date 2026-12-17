import { useCallback } from 'react';
import { AmountList } from '../components/AmountList';
import { Button } from '../components/Button';
import { Logo } from '../components/Logo';
import { ProductImage } from '../components/ProductImage';
import { StatusMark, type Mark } from '../components/StatusMark';
import type { TransactionStatus } from '../domain/types';
import { useCountdown } from '../hooks/use-countdown';
import { useScreenFocus } from '../hooks/use-screen-focus';
import { checkoutFinished, detailsReopened } from '../store/checkout-slice';
import { loadProducts } from '../store/products-slice';
import { screenOpened } from '../store/session-slice';
import { useAppDispatch, useAppSelector } from '../store/store';

const REDIRECT_SECONDS = 20;

interface View {
  mark: Mark;
  tone: string;
  panel: string;
  title: string;
  text: string;
  summary: string;
  retry?: string;
}

const REJECTED: View = {
  mark: 'cross',
  tone: 'bg-[#fae3e0] text-danger',
  panel: 'bg-[#fdf3f1]',
  title: 'Tu tarjeta fue rechazada',
  text: 'No se realizó ningún cobro. Revisa los datos y el cupo, o intenta con otra tarjeta.',
  summary: 'Tu compra sigue esperando',
  retry: 'Intentar con otra tarjeta',
};

const VIEWS: Record<TransactionStatus, View> = {
  PENDING: {
    mark: 'clock',
    tone: 'bg-field text-ink',
    panel: 'bg-field',
    title: 'Estamos confirmando tu pago',
    text: 'Suele tardar unos segundos. Si recargas la página, retomamos desde aquí.',
    summary: 'Tu compra',
  },
  APPROVED: {
    mark: 'check',
    tone: 'bg-[#d5ecdf] text-[#14613b]',
    panel: 'bg-[#eff7f2]',
    title: 'Pago aprobado',
    text: 'Ya asignamos tu producto y preparamos la entrega.',
    summary: 'Tu compra',
  },
  DECLINED: REJECTED,
  VOIDED: {
    ...REJECTED,
    title: 'El pago fue anulado',
    text: 'La compra no se completó. Puedes intentarlo otra vez cuando quieras.',
    retry: 'Intentar de nuevo',
  },
  ERROR: {
    mark: 'alert',
    tone: 'bg-[#fbe8c8] text-[#7a4a00]',
    panel: 'bg-[#fdf7ec]',
    title: 'No pudimos completar el pago',
    text: 'Hubo un problema al procesarlo y la compra no se completó. Intenta de nuevo en un momento.',
    summary: 'Tu compra sigue esperando',
    retry: 'Intentar de nuevo',
  },
};

export const ResultScreen = () => {
  const dispatch = useAppDispatch();
  const heading = useScreenFocus();
  const { transaction, details } = useAppSelector(({ checkout }) => checkout);
  const status = transaction?.status ?? 'PENDING';
  const view = VIEWS[status];
  const isApproved = status === 'APPROVED';

  const finish = useCallback(() => {
    dispatch(checkoutFinished());
    void dispatch(loadProducts());
  }, [dispatch]);
  const remaining = useCountdown(REDIRECT_SECONDS, isApproved, finish);

  const openPurchases = () => {
    finish();
    dispatch(screenOpened('purchases'));
  };

  return (
    <div className="mx-auto flex min-h-dvh max-w-6xl flex-col px-5 lg:px-10">
      <header className="flex h-14 shrink-0 items-center lg:h-20">
        <Logo />
      </header>

      <main className="grid grow content-start gap-x-20 gap-y-6 lg:grid-cols-2 lg:grid-rows-[1fr_auto_auto_1fr] lg:gap-y-0 lg:pb-20">
        <div role="status" className="pt-3 lg:row-start-2 lg:pt-0">
          <StatusMark key={status} mark={view.mark} className={view.tone} />
          <h1
            ref={heading}
            tabIndex={-1}
            className="mt-5 text-[2rem] leading-[1.05] font-bold tracking-tight lg:mt-7 lg:text-6xl"
          >
            {view.title}
          </h1>
          <p className="mt-3 max-w-md text-pretty text-muted lg:mt-5 lg:text-lg">{view.text}</p>
          {view.retry && transaction?.statusMessage && (
            <p className="mt-3 max-w-md text-sm">
              <span className="font-semibold">Motivo:</span> {transaction.statusMessage}
            </p>
          )}
        </div>

        {transaction && (
          <section
            aria-labelledby="purchase-title"
            className={`animate-rise self-center rounded-[1.75rem] p-5 sm:p-8 lg:col-start-2 lg:row-span-4 lg:row-start-1 ${view.panel}`}
          >
            <h2 id="purchase-title" className="font-sans text-sm font-semibold">
              {view.summary}
            </h2>
            <div className="mt-3 flex items-center gap-4 lg:mt-5 lg:gap-6">
              <ProductImage
                url={transaction.product.imageUrl}
                sizes="(min-width: 64rem) 144px, 80px"
                className="size-20 shrink-0 lg:size-36"
              />
              <div>
                <p className="font-semibold lg:text-xl">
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
              </div>
            </div>

            <div className="mt-4 lg:mt-6">
              <AmountList
                product={transaction.amounts.productInCents}
                baseFee={transaction.amounts.baseFeeInCents}
                deliveryFee={transaction.amounts.deliveryFeeInCents}
              />
            </div>

            <dl className="mt-5 grid gap-3 border-t border-line pt-4 text-sm wrap-anywhere">
              {isApproved && details.addressLine && (
                <div>
                  <dt className="text-muted">Entrega</dt>
                  <dd>
                    {details.addressLine}, {details.city}
                  </dd>
                </div>
              )}
              <div>
                <dt className="text-muted">Transacción</dt>
                <dd>{transaction.id}</dd>
              </div>
            </dl>
          </section>
        )}

        {status !== 'PENDING' && (
          <div className="sticky bottom-0 -mx-5 mt-auto border-t border-line bg-white px-5 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))] lg:static lg:row-start-3 lg:mx-0 lg:mt-9 lg:border-0 lg:p-0">
            <div className="flex flex-col gap-2.5 lg:flex-row">
              {view.retry && (
                <Button onClick={() => dispatch(detailsReopened())}>{view.retry}</Button>
              )}
              <Button variant={isApproved ? 'primary' : 'secondary'} onClick={finish}>
                Volver a la tienda
              </Button>
              {isApproved && (
                <Button variant="secondary" onClick={openPurchases}>
                  Ver mis compras
                </Button>
              )}
            </div>
            {isApproved && (
              <p className="mt-3 text-center text-sm text-muted lg:text-left">
                Volverás automáticamente en {remaining} s
              </p>
            )}
          </div>
        )}
      </main>
    </div>
  );
};
