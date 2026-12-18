import { fireEvent, act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Provider } from 'react-redux';
import { App } from '../src/App';
import { createStore } from '../src/store/store';
import { account, admin, fakeApi, products, purchase, setup, transaction } from './fake-api';

const PAYMENT = 'POST /api/v1/transactions/transaction-1/payment';
const SYNC = 'POST /api/v1/transactions/transaction-1/sync';
const TOKENS = 'POST https://gateway.test/tokens/cards';

const open = () =>
  render(
    <Provider store={createStore()}>
      <App />
    </Provider>,
  );

const button = (name: string | RegExp) => screen.findByRole('button', { name });

const fillForm = async (user: ReturnType<typeof userEvent.setup>) => {
  const values = {
    'Número de tarjeta': '4242424242424242',
    'Nombre en la tarjeta': 'Ana Gómez',
    Vencimiento: '1260',
    CVC: '123',
    'Nombre completo': 'Ana Gómez',
    Correo: 'ana@example.com',
    Teléfono: '3001234567',
    Dirección: 'Calle 93 # 11-27',
    Ciudad: 'Bogotá',
    Departamento: 'Cundinamarca',
  };
  for (const [label, value] of Object.entries(values)) {
    const input = screen.getByLabelText(label);
    await user.clear(input);
    await user.type(input, value);
  }
};

const reachSummary = async () => {
  const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
  const view = open();
  await user.click(await button('Agregar una unidad'));
  await user.click(await button('Pagar con tarjeta'));
  await fillForm(user);
  await user.click(await button('Continuar'));
  await screen.findByRole('heading', { name: 'Resumen' });
  return { user, view };
};

const acceptAndPay = async (user: ReturnType<typeof userEvent.setup>) => {
  for (const consent of await screen.findAllByRole('checkbox')) await user.click(consent);
  await user.click(await button(/^Pagar \$/));
};

const guest = { 'GET /api/v1/session': { body: { account: null } } };
const UNAUTHENTICATED = {
  status: 401,
  body: { code: 'UNAUTHENTICATED', message: 'Inicia sesión para continuar' },
};

const signIn = async (user: ReturnType<typeof userEvent.setup>) => {
  await user.type(await screen.findByLabelText('Correo'), account.email);
  await user.type(screen.getByLabelText('Contraseña'), 'secreta');
  await user.click(await button('Ingresar'));
};

describe('App', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it('asks guests to sign in before paying and continues the purchase', async () => {
    const api = fakeApi(guest);
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    open();
    expect(await button('Ingresar')).toBeVisible();
    await user.click(await button('Pagar con tarjeta'));
    expect(await screen.findByText('Después continúas con tu compra.')).toBeVisible();

    await user.click(await button('Volver a la tienda'));
    await user.click(await button('Pagar con tarjeta'));
    await signIn(user);
    expect(await screen.findByRole('dialog')).toBeVisible();
    expect(api.callsTo('POST /api/v1/session')[0]!.body).toEqual({
      email: account.email,
      password: 'secreta',
    });
    expect(JSON.stringify(localStorage)).not.toContain('secreta');
  });

  it('explains wrong credentials and offers the demo accounts', async () => {
    const api = fakeApi({
      ...guest,
      'POST /api/v1/session': {
        status: 401,
        body: { code: 'INVALID_CREDENTIALS', message: 'El correo o la contraseña no coinciden' },
      },
    });
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    open();
    await user.click(await button('Ingresar'));
    await signIn(user);
    expect(await screen.findByRole('alert')).toHaveTextContent('no coinciden');

    api.handlers['POST /api/v1/session'] = { body: { account: admin } };
    await user.click(await button(/^Administrador/));
    expect(await button('Mis compras')).toBeVisible();
    expect(api.callsTo('POST /api/v1/session')[1]!.body.email).toBe(admin.email);
  });

  it('lists the purchases of the account and signs out', async () => {
    const api = fakeApi();
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    open();
    await user.click(await button('Mis compras'));
    expect(await screen.findByText('2 × Audífonos Aura')).toBeVisible();
    expect(screen.getByText('Camila Cliente · Cuenta cliente')).toBeVisible();
    expect(screen.getByText('Pagada')).toBeVisible();
    expect(screen.queryByText('Compró Camila Cliente')).not.toBeInTheDocument();

    api.handlers['GET /api/v1/transactions'] = { body: [] };
    await user.click(await button('Ir a la tienda'));
    await user.click(await button('Mis compras'));
    await user.click(await button('Ver productos'));
    await user.click(await button('Salir'));
    expect(await button('Ingresar')).toBeVisible();
    expect(api.callsTo('DELETE /api/v1/session')).toHaveLength(1);
  });

  it('shows the admin who bought and recovers from a failure', async () => {
    const api = fakeApi({
      'GET /api/v1/session': { body: { account: admin } },
      'GET /api/v1/transactions': { status: 500 },
    });
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    open();
    await user.click(await button('Mis compras'));
    const retry = await button('Reintentar');
    api.handlers['GET /api/v1/transactions'] = { body: [purchase('DECLINED')] };
    await user.click(retry);
    expect(await screen.findByText('Compró Camila Cliente')).toBeVisible();
    expect(screen.getByRole('heading', { name: 'Compras de la tienda' })).toBeVisible();
    expect(screen.getByText('Rechazada')).toBeVisible();
  });

  it('asks to sign in again when the session ends and keeps the progress', async () => {
    const api = fakeApi();
    const { user } = await reachSummary();
    api.handlers['POST /api/v1/customers'] = UNAUTHENTICATED;
    await acceptAndPay(user);
    expect(await screen.findByRole('alert')).toHaveTextContent('Tu sesión terminó');

    await signIn(user);
    expect(await screen.findByRole('heading', { name: 'Resumen' })).toBeVisible();
  });

  it('does not show the progress of one account to another', async () => {
    const api = fakeApi();
    const { view } = await reachSummary();
    view.unmount();
    api.handlers['GET /api/v1/session'] = { body: { account: admin } };
    open();

    expect(await screen.findByRole('heading', { name: 'Audífonos Aura' })).toBeVisible();
    expect(localStorage.getItem('store-checkout')).not.toContain('Calle 93');
  });

  it('shows the summary as a modal over the store and returns with Escape', async () => {
    fakeApi();
    await reachSummary();
    expect(screen.getByRole('dialog', { name: 'Resumen' })).toBeVisible();
    expect(screen.getByRole('heading', { level: 1, name: 'Audífonos Aura' })).toBeInTheDocument();

    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Tab' });
    expect(screen.getByRole('dialog', { name: 'Resumen' })).toBeVisible();
    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' });
    expect(await screen.findByRole('dialog', { name: 'Pago y entrega' })).toBeVisible();
  });

  it('shows the free delivery of premium accounts', async () => {
    fakeApi({
      'GET /api/v1/checkout/setup': {
        body: { ...setup, fees: { ...setup.fees, deliveryFeeInCents: 0 } },
      },
    });
    await reachSummary();

    expect(screen.getByText('Gratis')).toBeVisible();
    expect(screen.getByText(/202\.500/, { selector: 'dd' })).toBeVisible();
  });

  it('keeps the store open when the session cannot be checked', async () => {
    fakeApi({ 'GET /api/v1/session': { status: 500 } });
    open();
    expect(await button('Ingresar')).toBeVisible();
  });

  it('shows the products with their stock and limits the quantity', async () => {
    fakeApi();
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    open();

    expect(screen.getByRole('status')).toHaveTextContent('Cargando productos…');
    expect(await screen.findByRole('heading', { name: 'Audífonos Aura' })).toBeVisible();
    expect(screen.getByText('3 disponibles')).toBeVisible();

    const add = await button('Agregar una unidad');
    await user.click(add);
    await user.click(add);
    expect(add).toBeDisabled();
    await user.click(await button('Quitar una unidad'));
    expect(within(screen.getByRole('group', { name: 'Cantidad' })).getByText('2')).toBeVisible();

    await user.click(await button('Parlante Eco'));
    expect(screen.getByRole('heading', { name: 'Parlante Eco' })).toBeVisible();
    expect(await button('Agotado')).toBeDisabled();
    expect(await button(/^Blanco/)).toHaveTextContent('Agotado');
  });

  it('changes the price, stock and photo with the color', async () => {
    const api = fakeApi();
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    open();
    const pink = await button(/^Rosa/);
    expect(pink).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByText(/100\.000/)).toBeVisible();

    const lilac = await button(/^Lila/);
    expect(lilac).toHaveTextContent('5 disponibles');
    expect(lilac).toHaveTextContent('Más vendido');
    await user.click(lilac);
    expect(pink).toHaveAttribute('aria-pressed', 'false');
    expect(screen.getByText(/120\.000/)).toBeVisible();
    expect(screen.getByRole('img', { name: 'Audífonos Aura, color lila' })).toHaveAttribute(
      'src',
      '/aura-2.webp',
    );

    await user.click(await button('Pagar con tarjeta'));
    await fillForm(user);
    await user.click(await button('Continuar'));
    expect(await screen.findByText('Color lila')).toBeVisible();
    await acceptAndPay(user);
    await waitFor(() => expect(api.callsTo('POST /api/v1/transactions')).toHaveLength(1));
    expect(api.callsTo('POST /api/v1/transactions')[0]!.body.productId).toBe('product-3');
  });

  it('reports an empty store', async () => {
    fakeApi({ 'GET /api/v1/products': { body: [] } });
    open();
    expect(await screen.findByText('Pronto tendremos productos nuevos')).toBeVisible();
  });

  it('lets the customer retry when the store does not load', async () => {
    const api = fakeApi({ 'GET /api/v1/products': { status: 500 } });
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    open();

    const retry = await button('Reintentar');
    api.handlers['GET /api/v1/products'] = { body: products };
    await user.click(retry);
    expect(await screen.findByRole('heading', { name: 'Audífonos Aura' })).toBeVisible();
  });

  it('explains the errors and focuses the first one', async () => {
    const api = fakeApi();
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    open();
    await user.click(await button('Pagar con tarjeta'));
    await user.click(await button('Continuar'));

    const number = screen.getByLabelText('Número de tarjeta');
    expect(number).toHaveFocus();
    expect(number).toHaveAccessibleDescription('Escribe los 16 dígitos de la tarjeta');
    expect(api.callsTo(TOKENS)).toHaveLength(0);

    await user.type(number, '5555555555554444');
    expect(number).toBeValid();
    expect(screen.getByRole('img', { name: 'Mastercard' })).toBeVisible();
    expect(screen.queryByRole('img', { name: 'Visa' })).not.toBeInTheDocument();

    const email = screen.getByLabelText('Correo');
    await user.type(email, 'ana');
    await user.tab();
    expect(email).toHaveAccessibleDescription('Escribe un correo válido');

    await user.click(await button('Cerrar'));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('closes the form with the escape key', async () => {
    fakeApi();
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    open();
    await user.click(await button('Pagar con tarjeta'));
    const dialog = screen.getByRole('dialog');
    act(() => void dialog.dispatchEvent(new Event('cancel', { cancelable: true })));

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('completes the purchase and returns to the store', async () => {
    const api = fakeApi({ [SYNC]: { body: transaction() } });
    const { user } = await reachSummary();

    expect(api.callsTo(TOKENS)[0]!.body).toEqual({
      number: '4242424242424242',
      cvc: '123',
      exp_month: '12',
      exp_year: '60',
      card_holder: 'Ana Gómez',
    });
    expect(screen.getByText(/214\.500/, { selector: 'dd' })).toBeVisible();
    expect(await button(/^Pagar \$/)).toBeDisabled();

    await user.click(await button('Ver datos'));
    expect(await button('Ocultar datos')).toHaveAttribute('aria-expanded', 'true');

    await acceptAndPay(user);
    expect(
      await screen.findByRole('heading', { name: 'Estamos confirmando tu pago' }),
    ).toBeVisible();
    expect(api.callsTo('POST /api/v1/transactions')[0]).toMatchObject({
      headers: { 'Idempotency-Key': '00000000-0000-4000-8000-000000000001' },
      body: {
        productId: 'product-1',
        customerId: 'customer-1',
        quantity: 2,
        delivery: { city: 'Bogotá', postalCode: null, notes: null },
      },
    });
    expect(api.callsTo(PAYMENT)[0]!.body).toEqual({
      cardToken: 'card-token',
      installments: 1,
      termsToken: 'terms-token',
      personalDataToken: 'personal-token',
    });

    api.handlers[SYNC] = { body: transaction('APPROVED') };
    await act(() => jest.advanceTimersByTimeAsync(2500));
    expect(screen.getByRole('heading', { name: 'Pago aprobado' })).toBeVisible();

    const loads = api.callsTo('GET /api/v1/products').length;
    for (let second = 0; second < 20; second += 1) {
      await act(() => jest.advanceTimersByTimeAsync(1000));
    }
    expect(screen.getByRole('heading', { name: 'Audífonos Aura' })).toBeVisible();
    expect(api.callsTo('GET /api/v1/products')).toHaveLength(loads + 1);
    expect(localStorage.getItem('store-checkout')).not.toContain('Ana');
  });

  it('never stores the card number or the security code', async () => {
    fakeApi();
    await reachSummary();

    const stored = localStorage.getItem('store-checkout');
    expect(stored).toContain('card-token');
    expect(stored).not.toContain('4242424242424242');
    expect(stored).not.toContain('4242 4242');
    expect(stored).not.toContain('cvc');
  });

  it('recovers the summary after a refresh', async () => {
    fakeApi();
    const { view } = await reachSummary();
    view.unmount();
    open();

    expect(screen.getByRole('status')).toHaveTextContent('Recuperando tu compra…');
    expect(await screen.findByRole('heading', { name: 'Resumen' })).toBeVisible();
    expect(screen.getByText('Termina en 4242')).toBeVisible();
    expect(await screen.findByText('2 ×', { exact: false })).toBeVisible();
  });

  it('recovers a payment interrupted by a refresh', async () => {
    const api = fakeApi({ [PAYMENT]: () => new Promise(() => undefined) });
    const { user, view } = await reachSummary();
    await acceptAndPay(user);
    await waitFor(() => expect(api.callsTo(PAYMENT)).toHaveLength(1));
    expect(await button('Procesando pago…')).toBeDisabled();
    view.unmount();
    open();

    expect(await screen.findByRole('heading', { name: 'Pago aprobado' })).toBeVisible();
    expect(api.callsTo(PAYMENT)).toHaveLength(1);
  });

  it('keeps the delivery data to retry with another card', async () => {
    fakeApi({ [PAYMENT]: { body: transaction('DECLINED') } });
    const { user } = await reachSummary();
    await acceptAndPay(user);

    expect(await screen.findByRole('heading', { name: 'Tu tarjeta fue rechazada' })).toBeVisible();
    await user.click(await button('Intentar con otra tarjeta'));
    expect(await screen.findByLabelText('Dirección')).toHaveValue('Calle 93 # 11-27');
    expect(screen.getByLabelText('Número de tarjeta')).toHaveValue('');
  });

  it.each([
    ['DECLINED', 'Tu tarjeta fue rechazada', 'Intentar con otra tarjeta'],
    ['VOIDED', 'El pago fue anulado', 'Intentar de nuevo'],
    ['ERROR', 'No pudimos completar el pago', 'Intentar de nuevo'],
  ] as const)('explains a payment that ended as %s', async (status, title, retry) => {
    fakeApi({
      [PAYMENT]: { body: { ...transaction(status), statusMessage: 'Fondos insuficientes' } },
    });
    const { user } = await reachSummary();
    await acceptAndPay(user);

    expect(await screen.findByRole('heading', { name: title })).toBeVisible();
    expect(screen.getByText('Fondos insuficientes')).toBeVisible();
    expect(await button(retry)).toBeVisible();
    expect(screen.queryByText(/Volverás automáticamente/)).not.toBeInTheDocument();
  });

  it('opens the purchases after an approved payment', async () => {
    fakeApi({ [PAYMENT]: { body: transaction('APPROVED') } });
    const { user } = await reachSummary();
    await acceptAndPay(user);

    expect(await screen.findByText('Calle 93 # 11-27, Bogotá')).toBeVisible();
    await user.click(await button('Ver mis compras'));
    expect(await screen.findByRole('heading', { name: 'Mis compras' })).toBeVisible();
  });

  it('shows the API error and allows paying again', async () => {
    const api = fakeApi({
      'POST /api/v1/transactions': {
        status: 409,
        body: { code: 'OUT_OF_STOCK', message: 'No hay unidades suficientes del producto' },
      },
    });
    const { user } = await reachSummary();
    await acceptAndPay(user);
    expect(await screen.findByRole('alert')).toHaveTextContent('No hay unidades suficientes');

    api.handlers['POST /api/v1/transactions'] = { body: transaction('PENDING', false) };
    await user.click(await button(/^Pagar \$/));
    expect(await screen.findByRole('heading', { name: 'Pago aprobado' })).toBeVisible();
    expect(api.callsTo('POST /api/v1/customers')).toHaveLength(1);
  });

  it('repeats a failed attempt with the same idempotency key', async () => {
    const api = fakeApi({ 'POST /api/v1/customers': { status: 500, body: {} } });
    const { user } = await reachSummary();
    await acceptAndPay(user);
    expect(await screen.findByRole('alert')).toBeVisible();

    api.handlers['POST /api/v1/customers'] = { body: { id: 'customer-1' } };
    await user.click(await button(/^Pagar \$/));
    expect(await screen.findByRole('heading', { name: 'Pago aprobado' })).toBeVisible();
    const keys = [
      ...api.callsTo('POST /api/v1/customers'),
      ...api.callsTo('POST /api/v1/transactions'),
    ].map(({ headers }) => headers['Idempotency-Key']);
    expect(keys).toHaveLength(3);
    expect(new Set(keys).size).toBe(1);
  });

  it('reports an invalid card and connection failures', async () => {
    const api = fakeApi({ [TOKENS]: { status: 422, body: {} } });
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    open();
    await user.click(await button('Pagar con tarjeta'));
    await fillForm(user);
    await user.selectOptions(screen.getByLabelText('Cuotas'), '3');
    await user.click(await button('Continuar'));
    expect(await screen.findByRole('alert')).toHaveTextContent('No pudimos validar la tarjeta');

    api.handlers[TOKENS] = () => Promise.reject(new TypeError('fetch failed'));
    await user.click(await button('Continuar'));
    await waitFor(() =>
      expect(screen.getByRole('alert')).toHaveTextContent('No pudimos conectarnos'),
    );

    api.handlers[TOKENS] = { body: { data: { id: 'card-token' } } };
    await user.click(await button('Continuar'));
    expect(await screen.findByText('3 cuotas')).toBeVisible();
    await user.click(await button('Volver a los datos'));
    expect(await screen.findByRole('dialog')).toBeVisible();
  });

  it('retries the total when the setup fails after a refresh', async () => {
    const api = fakeApi();
    const { user, view } = await reachSummary();
    view.unmount();
    api.handlers['GET /api/v1/checkout/setup'] = { status: 503 };
    open();

    expect(await screen.findByRole('alert')).toHaveTextContent('Algo salió mal');
    api.handlers['GET /api/v1/checkout/setup'] = { body: setup };
    await user.click(await button('Reintentar'));
    expect(await button(/^Pagar \$/)).toBeVisible();
  });
});
