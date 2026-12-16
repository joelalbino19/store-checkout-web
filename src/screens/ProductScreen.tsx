import { Button } from '../components/Button';
import { CheckoutDialog } from '../components/CheckoutDialog';
import { ColorPicker } from '../components/ColorPicker';
import { Logo } from '../components/Logo';
import { QuantityStepper } from '../components/QuantityStepper';
import { formatMoney } from '../domain/money';
import { checkoutOpened, productSelected, quantityChanged } from '../store/checkout-slice';
import { loadProducts } from '../store/products-slice';
import { selectProduct, selectProducts, useAppDispatch, useAppSelector } from '../store/store';

const MAX_PER_PURCHASE = 10;

export const ProductScreen = () => {
  const dispatch = useAppDispatch();
  const items = useAppSelector(selectProducts);
  const status = useAppSelector(({ products }) => products.status);
  const { step, quantity } = useAppSelector(({ checkout }) => checkout);
  const product = useAppSelector(selectProduct);

  if (!product) {
    return (
      <main className="grid min-h-dvh place-items-center px-6 text-center">
        {status === 'failed' ? (
          <div className="space-y-5">
            <h1 className="text-3xl font-bold">No pudimos cargar la tienda</h1>
            <p className="text-muted">Revisa tu conexión e intenta de nuevo.</p>
            <Button className="mx-auto" onClick={() => void dispatch(loadProducts())}>
              Reintentar
            </Button>
          </div>
        ) : (
          <p role="status" className="animate-pulse text-muted">
            {status === 'ready' ? 'Pronto tendremos productos nuevos' : 'Cargando productos…'}
          </p>
        )}
      </main>
    );
  }

  const models = items.filter(
    ({ model }, index) => items.findIndex((item) => item.model === model) === index,
  );
  const colors = items.filter(({ model }) => model === product.model);
  const max = Math.min(product.availableUnits, MAX_PER_PURCHASE);
  const units = Math.max(1, Math.min(quantity, max));

  return (
    <div className="mx-auto flex min-h-dvh max-w-7xl flex-col px-5 lg:px-10">
      <header className="flex h-14 shrink-0 items-center justify-between lg:h-20">
        <Logo />
        <p className="text-sm text-muted">Pago seguro con tarjeta</p>
      </header>

      <main className="grid grow content-start gap-x-16 gap-y-4 pb-28 lg:grid-cols-[1.1fr_1fr] lg:content-center lg:items-center lg:pb-12">
        <div className="grid justify-items-center">
          <img
            key={product.imageUrl}
            src={product.imageUrl}
            alt={`${product.name}, color ${product.color.name.toLowerCase()}`}
            width={1000}
            height={1000}
            fetchPriority="high"
            className="aspect-square w-full max-w-[min(100%,36dvh)] animate-float object-contain lg:max-w-[min(100%,74dvh)]"
          />
        </div>

        <div className="lg:max-w-md">
          <nav aria-label="Productos" className="mb-4 grid grid-cols-4 gap-2.5 lg:mb-10 lg:gap-3">
            {models.map((item) => (
              <button
                key={item.model}
                type="button"
                aria-label={item.name}
                aria-pressed={item.model === product.model}
                onClick={() => dispatch(productSelected(item.id))}
                className="rounded-xl border border-transparent p-1.5 opacity-60 transition hover:opacity-100 aria-pressed:border-ink aria-pressed:opacity-100"
              >
                <img
                  src={item.model === product.model ? product.imageUrl : item.imageUrl}
                  alt=""
                  width={1000}
                  height={1000}
                  className="aspect-[4/3] w-full object-contain lg:aspect-square"
                />
              </button>
            ))}
          </nav>

          <section aria-live="polite">
            <h1 className="text-[1.75rem] leading-tight font-bold tracking-tight lg:text-5xl lg:leading-[1.05]">
              {product.name}
            </h1>
            <p
              key={product.id}
              className="mt-1 animate-float font-display text-2xl tabular-nums lg:mt-4 lg:text-3xl"
            >
              {formatMoney(product.priceInCents)}
            </p>
          </section>

          <div className="mt-3 lg:mt-6">
            <ColorPicker
              options={colors}
              selectedId={product.id}
              onSelect={(id) => dispatch(productSelected(id))}
            />
          </div>

          <p className="mt-4 text-pretty text-muted lg:mt-6 lg:text-lg">{product.description}</p>

          <div className="fixed inset-x-0 bottom-0 z-10 flex gap-3 border-t border-line bg-white px-5 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))] lg:static lg:mt-7 lg:border-0 lg:p-0">
            <QuantityStepper
              value={units}
              max={max}
              onChange={(value) => dispatch(quantityChanged(value))}
            />
            <Button
              className="grow px-4!"
              disabled={max === 0}
              onClick={() => {
                dispatch(quantityChanged(units));
                dispatch(checkoutOpened(product.id));
              }}
            >
              {max === 0 ? 'Agotado' : 'Pagar con tarjeta'}
            </Button>
          </div>
        </div>
      </main>
      {step === 'details' && <CheckoutDialog />}
    </div>
  );
};
