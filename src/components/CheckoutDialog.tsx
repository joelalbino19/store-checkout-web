import { useEffect, useRef, useState, type FormEvent } from 'react';
import { tokenizeCard } from '../api/client';
import { detectBrand, formatCardNumber, formatExpiry } from '../domain/card';
import type { CardData, Details } from '../domain/types';
import {
  validateField,
  validateForm,
  type FormErrors,
  type FormValues,
} from '../domain/validation';
import { cardConfirmed, checkoutClosed, detailsChanged, loadSetup } from '../store/checkout-slice';
import { useAppDispatch, useAppSelector } from '../store/store';
import { Button } from './Button';
import { CardBrandMark } from './CardBrandMark';
import { Field } from './Field';

const EMPTY_CARD: CardData = { number: '', holder: '', expiry: '', cvc: '' };
const INSTALLMENTS = [1, 2, 3, 6, 12, 24, 36];

const FORMATTERS: Partial<Record<keyof FormValues, (value: string) => string>> = {
  number: formatCardNumber,
  expiry: formatExpiry,
  cvc: (value) => value.replace(/\D/g, '').slice(0, 3),
};

const isCardField = (name: keyof FormValues): name is keyof CardData => name in EMPTY_CARD;

export const CheckoutDialog = () => {
  const dispatch = useAppDispatch();
  const details = useAppSelector(({ checkout }) => checkout.details);
  const dialog = useRef<HTMLDialogElement>(null);
  const [card, setCard] = useState(EMPTY_CARD);
  const [installments, setInstallments] = useState(1);
  const [errors, setErrors] = useState<FormErrors>({});
  const [submitting, setSubmitting] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);

  const values: FormValues = { ...card, ...details };
  const brand = detectBrand(card.number);

  useEffect(() => {
    const element = dialog.current;
    element?.showModal();
    return () => element?.close();
  }, []);

  const change = (name: keyof FormValues, input: string) => {
    const value = FORMATTERS[name]?.(input) ?? input;
    if (isCardField(name)) setCard((current) => ({ ...current, [name]: value }));
    else dispatch(detailsChanged({ [name]: value } as Partial<Details>));
    if (errors[name]) setErrors((current) => ({ ...current, [name]: validateField(name, value) }));
  };

  const field = (name: keyof FormValues, label: string) => ({
    name,
    label,
    value: values[name],
    error: errors[name],
    onChange: ({ target }: { target: HTMLInputElement }) => change(name, target.value),
    onBlur: () => {
      if (values[name])
        setErrors((current) => ({ ...current, [name]: validateField(name, values[name]) }));
    },
  });

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const found = validateForm(values);
    setErrors(found);
    const invalid = [...form.querySelectorAll('input')].find(({ name }) => name in found);
    if (invalid) return invalid.focus();

    setSubmitting(true);
    setFailure(null);
    try {
      const setup = await dispatch(loadSetup()).unwrap();
      dispatch(cardConfirmed(await tokenizeCard(card, installments, setup)));
    } catch (error) {
      setFailure((error as Error).message);
      setSubmitting(false);
    }
  };

  return (
    <dialog
      ref={dialog}
      aria-labelledby="checkout-title"
      className="sheet flex-col overflow-hidden bg-white text-ink open:flex"
      onCancel={(event) => {
        event.preventDefault();
        dispatch(checkoutClosed());
      }}
    >
      <form noValidate onSubmit={submit} className="flex min-h-0 flex-col">
        <header className="flex items-center justify-between px-5 pt-5 pb-3 sm:px-8">
          <h2 id="checkout-title" className="text-2xl font-bold tracking-tight">
            Pago y entrega
          </h2>
          <button
            type="button"
            aria-label="Cerrar"
            className="-mr-2 grid size-11 place-items-center rounded-full text-2xl hover:bg-field"
            onClick={() => dispatch(checkoutClosed())}
          >
            ×
          </button>
        </header>

        <div className="grid gap-x-10 gap-y-8 overflow-y-auto px-5 pt-2 pb-6 sm:px-8 md:grid-cols-2">
          <fieldset className="grid grid-cols-2 content-start gap-4">
            <legend className="mb-4 font-semibold">Tarjeta de crédito</legend>
            <Field
              {...field('number', 'Número de tarjeta')}
              className="col-span-2"
              inputMode="numeric"
              autoComplete="cc-number"
              placeholder="0000 0000 0000 0000"
              adornment={
                brand ? (
                  <CardBrandMark brand={brand} />
                ) : (
                  <>
                    <CardBrandMark brand="VISA" />
                    <CardBrandMark brand="MASTERCARD" />
                  </>
                )
              }
            />
            <Field
              {...field('holder', 'Nombre en la tarjeta')}
              className="col-span-2"
              autoComplete="cc-name"
            />
            <Field
              {...field('expiry', 'Vencimiento')}
              inputMode="numeric"
              autoComplete="cc-exp"
              placeholder="MM/AA"
            />
            <Field
              {...field('cvc', 'CVC')}
              type="password"
              inputMode="numeric"
              autoComplete="cc-csc"
              placeholder="123"
            />
            <div className="col-span-2">
              <label htmlFor="installments" className="mb-1.5 block text-sm font-medium">
                Cuotas
              </label>
              <select
                id="installments"
                value={installments}
                onChange={({ target }) => setInstallments(Number(target.value))}
                className="h-12 w-full rounded-xl border border-transparent bg-field px-3 text-base outline-none focus:border-ink"
              >
                {INSTALLMENTS.map((count) => (
                  <option key={count} value={count}>
                    {count === 1 ? '1 cuota' : `${count} cuotas`}
                  </option>
                ))}
              </select>
            </div>
            <p className="col-span-2 text-sm text-muted">
              No guardamos el número ni el CVC. Si recargas la página, tendrás que escribirlos otra
              vez.
            </p>
          </fieldset>

          <fieldset className="grid grid-cols-2 content-start gap-4">
            <legend className="mb-4 font-semibold">Datos de entrega</legend>
            <Field
              {...field('fullName', 'Nombre completo')}
              className="col-span-2"
              autoComplete="name"
            />
            <Field
              {...field('email', 'Correo')}
              className="col-span-2 sm:col-span-1"
              type="email"
              autoComplete="email"
            />
            <Field
              {...field('phone', 'Teléfono')}
              className="col-span-2 sm:col-span-1"
              type="tel"
              autoComplete="tel"
            />
            <Field
              {...field('addressLine', 'Dirección')}
              className="col-span-2"
              autoComplete="street-address"
            />
            <Field {...field('city', 'Ciudad')} autoComplete="address-level2" />
            <Field {...field('region', 'Departamento')} autoComplete="address-level1" />
            <Field
              {...field('postalCode', 'Código postal (opcional)')}
              className="col-span-2"
              inputMode="numeric"
              autoComplete="postal-code"
            />
            <Field {...field('notes', 'Indicaciones (opcional)')} className="col-span-2" />
          </fieldset>
        </div>

        <footer className="border-t border-line px-5 pt-4 pb-[max(1rem,env(safe-area-inset-bottom))] sm:px-8">
          {failure && (
            <p role="alert" className="mb-3 text-sm text-danger">
              {failure}
            </p>
          )}
          <Button type="submit" className="w-full" disabled={submitting}>
            {submitting ? 'Validando tarjeta…' : 'Ver resumen'}
          </Button>
        </footer>
      </form>
    </dialog>
  );
};
