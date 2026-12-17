import { useEffect, useState } from 'react';
import { formatMoney } from '../domain/money';
import { detailsReopened, loadSetup, pay } from '../store/checkout-slice';
import { selectProduct, useAppDispatch, useAppSelector } from '../store/store';
import { AmountList } from './AmountList';
import { Backdrop } from './Backdrop';
import { Button } from './Button';
import { CardBrandMark } from './CardBrandMark';
import { ProductImage } from './ProductImage';
import { Sheet } from './Sheet';

export const SummaryDialog = () => {
  const dispatch = useAppDispatch();
  const product = useAppSelector(selectProduct);
  const { details, card, quantity, setup, paying, error } = useAppSelector(
    ({ checkout }) => checkout,
  );
  const [revealed, setRevealed] = useState(false);
  const [accepted, setAccepted] = useState({ terms: false, personalData: false });

  const hasSetup = setup !== null;

  useEffect(() => {
    if (!hasSetup) void dispatch(loadSetup());
  }, [dispatch, hasSetup]);

  const goBack = () => {
    if (!paying) dispatch(detailsReopened());
  };

  const productAmount = (product?.priceInCents ?? 0) * quantity;
  const total =
    productAmount + (setup?.fees.baseFeeInCents ?? 0) + (setup?.fees.deliveryFeeInCents ?? 0);
  const consents = setup && [
    { key: 'terms', label: 'los términos y condiciones', url: setup.payment.terms.permalink },
    {
      key: 'personalData',
      label: 'el tratamiento de mis datos personales',
      url: setup.payment.personalData.permalink,
    },
  ];

  return (
    <Sheet labelledBy="summary-title" className="max-w-xl bg-ink text-white" onDismiss={goBack}>
      <Backdrop
        revealed={revealed}
        header={
          <header className="flex items-center gap-2 py-3">
            <button
              type="button"
              aria-label="Volver a los datos"
              disabled={paying}
              onClick={goBack}
              className="-ml-2 grid size-11 place-items-center rounded-full text-xl hover:bg-white/10 disabled:opacity-40"
            >
              ←
            </button>
            <h2 id="summary-title" className="grow text-2xl font-bold tracking-tight">
              Resumen
            </h2>
            <button
              type="button"
              aria-expanded={revealed}
              aria-controls="backdrop-details"
              onClick={() => setRevealed(!revealed)}
              className="min-h-11 rounded-full px-3 text-sm font-medium underline-offset-4 hover:underline"
            >
              {revealed ? 'Ocultar datos' : 'Ver datos'}
            </button>
          </header>
        }
        back={
          <dl className="grid gap-4 pb-7 text-sm wrap-anywhere sm:grid-cols-2">
            <div>
              <dt className="text-white/65">Entrega</dt>
              <dd>{details.fullName}</dd>
              <dd>{details.addressLine}</dd>
              <dd>
                {details.city}, {details.region}
              </dd>
            </div>
            <div>
              <dt className="text-white/65">Contacto</dt>
              <dd>{details.email}</dd>
              <dd>{details.phone}</dd>
            </div>
          </dl>
        }
      >
        {product && (
          <div className="flex items-center gap-4">
            <ProductImage url={product.imageUrl} sizes="80px" className="size-20" />
            <div>
              <p className="font-semibold">{product.name}</p>
              <p className="text-sm text-muted">Color {product.color.name.toLowerCase()}</p>
              <p className="text-sm text-muted">
                {quantity} × {formatMoney(product.priceInCents)}
              </p>
            </div>
          </div>
        )}
        {card && (
          <p className="my-4 flex items-center gap-3 rounded-xl bg-field px-4 py-3 text-sm">
            <CardBrandMark brand={card.brand} />
            <span className="grow">Termina en {card.lastFour}</span>
            <span className="text-muted">
              {card.installments === 1 ? '1 cuota' : `${card.installments} cuotas`}
            </span>
          </p>
        )}

        {setup && product && (
          <AmountList
            product={productAmount}
            baseFee={setup.fees.baseFeeInCents}
            deliveryFee={setup.fees.deliveryFeeInCents}
          />
        )}
        {!setup && !error && (
          <p role="status" className="animate-pulse py-8 text-center text-muted">
            Calculando el total…
          </p>
        )}

        <div className="mt-auto pt-5">
          {consents?.map(({ key, label, url }) => (
            <div key={key} className="mb-3 flex items-start gap-3 text-sm">
              <input
                id={key}
                type="checkbox"
                checked={accepted[key as keyof typeof accepted]}
                onChange={({ target }) => setAccepted({ ...accepted, [key]: target.checked })}
                className="size-5 shrink-0 accent-ink"
              />
              <label htmlFor={key}>
                Acepto{' '}
                <a
                  href={url}
                  target="_blank"
                  rel="noreferrer"
                  className="underline underline-offset-2"
                >
                  {label}
                </a>
              </label>
            </div>
          ))}
          {error && (
            <p role="alert" className="mt-4 text-sm text-danger">
              {error}
            </p>
          )}
          {setup ? (
            <Button
              className="mt-4 w-full"
              disabled={paying || !product || !accepted.terms || !accepted.personalData}
              onClick={() => void dispatch(pay())}
            >
              {paying ? 'Procesando pago…' : `Pagar ${formatMoney(total)}`}
            </Button>
          ) : (
            error && (
              <Button className="mt-4 w-full" onClick={() => void dispatch(loadSetup())}>
                Reintentar
              </Button>
            )
          )}
        </div>
      </Backdrop>
    </Sheet>
  );
};
