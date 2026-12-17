import { useState, type FormEvent } from 'react';
import { Button } from '../components/Button';
import { Field } from '../components/Field';
import { Logo } from '../components/Logo';
import { DEMO_ACCOUNTS, ROLE_NAMES } from '../domain/demo-accounts';
import { useScreenFocus } from '../hooks/use-screen-focus';
import { checkoutClosed } from '../store/checkout-slice';
import { login, screenOpened } from '../store/session-slice';
import { useAppDispatch, useAppSelector } from '../store/store';

export const LoginScreen = () => {
  const dispatch = useAppDispatch();
  const heading = useScreenFocus();
  const { submitting, error } = useAppSelector(({ session }) => session);
  const isBuying = useAppSelector(({ checkout }) => checkout.step !== 'product');
  const [credentials, setCredentials] = useState({ email: '', password: '' });

  const field = (name: keyof typeof credentials) => ({
    name,
    value: credentials[name],
    required: true,
    onChange: ({ target }: { target: HTMLInputElement }) =>
      setCredentials({ ...credentials, [name]: target.value }),
  });

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void dispatch(login(credentials));
  };

  const leave = () => {
    dispatch(checkoutClosed());
    dispatch(screenOpened('store'));
  };

  return (
    <div className="mx-auto min-h-dvh max-w-md px-5 pb-10">
      <header className="flex h-14 items-center justify-between lg:h-20">
        <Logo />
        <button
          type="button"
          onClick={leave}
          className="-mr-3 min-h-11 rounded-full px-3 text-sm font-medium underline-offset-4 hover:underline"
        >
          Volver a la tienda
        </button>
      </header>

      <main className="pt-6">
        <h1 ref={heading} tabIndex={-1} className="text-4xl font-bold tracking-tight">
          Ingresa a tu cuenta
        </h1>
        <p className="mt-2 text-muted">
          {isBuying ? 'Después continúas con tu compra.' : 'Compra y consulta tus pedidos.'}
        </p>

        <form onSubmit={submit} className="mt-7 grid gap-4">
          <Field {...field('email')} label="Correo" type="email" autoComplete="username" />
          <Field
            {...field('password')}
            label="Contraseña"
            type="password"
            autoComplete="current-password"
          />
          {error && (
            <p role="alert" className="text-sm text-danger">
              {error}
            </p>
          )}
          <Button type="submit" className="mt-1 w-full" disabled={submitting}>
            {submitting ? 'Ingresando…' : 'Ingresar'}
          </Button>
        </form>

        <section className="mt-9" aria-labelledby="demo-accounts">
          <h2 id="demo-accounts" className="font-sans text-sm font-semibold">
            Cuentas de demostración
          </h2>
          <ul className="mt-2 divide-y divide-line border-y border-line">
            {DEMO_ACCOUNTS.map(({ role, email, password, benefit }) => (
              <li key={role}>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => void dispatch(login({ email, password }))}
                  className="flex w-full items-center justify-between gap-4 py-3 text-left text-sm disabled:opacity-50"
                >
                  <span>
                    <span className="block font-semibold">{ROLE_NAMES[role]}</span>
                    <span className="block text-muted">{benefit}</span>
                  </span>
                  <span className="shrink-0 underline underline-offset-4">Entrar</span>
                </button>
              </li>
            ))}
          </ul>
          <p className="mt-3 text-sm text-muted">
            Son cuentas públicas: usa datos de entrega ficticios.
          </p>
        </section>
      </main>
    </div>
  );
};
