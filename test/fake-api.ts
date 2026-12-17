import type {
  Account,
  CheckoutSetup,
  Product,
  Purchase,
  Transaction,
  TransactionStatus,
} from '../src/domain/types';

export const account: Account = {
  id: 'account-1',
  email: 'cliente@nodo.test',
  fullName: 'Camila Cliente',
  role: 'CUSTOMER',
};

export const admin: Account = {
  id: 'account-3',
  email: 'admin@nodo.test',
  fullName: 'Andrea Admin',
  role: 'ADMIN',
};

export const products: Product[] = [
  {
    id: 'product-1',
    model: 'aura',
    name: 'Audífonos Aura',
    description: 'Con cancelación de ruido',
    color: { name: 'Rosa', hex: '#f0b3a6' },
    bestSeller: false,
    imageUrl: '/aura-1.webp',
    priceInCents: 10000000,
    availableUnits: 3,
  },
  {
    id: 'product-3',
    model: 'aura',
    name: 'Audífonos Aura',
    description: 'Con cancelación de ruido',
    color: { name: 'Lila', hex: '#c9a0ee' },
    bestSeller: true,
    imageUrl: '/aura-2.webp',
    priceInCents: 12000000,
    availableUnits: 5,
  },
  {
    id: 'product-2',
    model: 'eco',
    name: 'Parlante Eco',
    description: 'Sonido envolvente',
    color: { name: 'Blanco', hex: '#e4e4e2' },
    bestSeller: false,
    imageUrl: '/eco-1.webp',
    priceInCents: 5000000,
    availableUnits: 0,
  },
];

export const setup: CheckoutSetup = {
  fees: { baseFeeInCents: 250000, deliveryFeeInCents: 1200000 },
  payment: {
    publicKey: 'public-key',
    tokenizationUrl: 'https://gateway.test/tokens/cards',
    terms: { token: 'terms-token', permalink: 'https://gateway.test/terms.pdf' },
    personalData: { token: 'personal-token', permalink: 'https://gateway.test/data.pdf' },
  },
};

export const transaction = (
  status: TransactionStatus = 'PENDING',
  paymentStarted = true,
): Transaction => ({
  id: 'transaction-1',
  status,
  statusMessage: null,
  paymentStarted,
  quantity: 2,
  amounts: {
    productInCents: 20000000,
    baseFeeInCents: 250000,
    deliveryFeeInCents: 1200000,
    totalInCents: 21450000,
    currency: 'COP',
  },
  card: paymentStarted ? { brand: 'VISA', lastFour: '4242' } : { brand: null, lastFour: null },
  product: products[0]!,
});

export const purchase = (status: TransactionStatus = 'APPROVED'): Purchase => ({
  id: `purchase-${status}`,
  status,
  quantity: 2,
  totalInCents: 21450000,
  createdAt: '2026-01-15T17:00:00.000Z',
  buyerName: account.fullName,
  product: products[0]!,
});

interface Reply {
  status?: number;
  body?: unknown;
}

type Handler = Reply | (() => Reply | Promise<Reply>);

const defaults: Record<string, Handler> = {
  'GET /api/v1/session': { body: { account } },
  'POST /api/v1/session': { body: { account } },
  'DELETE /api/v1/session': { body: { account: null } },
  'GET /api/v1/transactions': { body: [purchase()] },
  'GET /api/v1/products': { body: products },
  'GET /api/v1/checkout/setup': { body: setup },
  'POST https://gateway.test/tokens/cards': { body: { data: { id: 'card-token' } } },
  'POST /api/v1/customers': { body: { id: 'customer-1' } },
  'POST /api/v1/transactions': { body: transaction('PENDING', false) },
  'POST /api/v1/transactions/transaction-1/payment': { body: transaction() },
  'POST /api/v1/transactions/transaction-1/sync': { body: transaction('APPROVED') },
};

export const fakeApi = (overrides: Record<string, Handler> = {}) => {
  const handlers = { ...defaults, ...overrides };
  const fetchMock = jest.fn(async (url: string, init?: RequestInit) => {
    const key = `${init?.method ?? 'GET'} ${url}`;
    const handler = handlers[key];
    if (!handler) throw new Error(`Solicitud inesperada: ${key}`);
    const { status = 200, body } = typeof handler === 'function' ? await handler() : handler;
    return {
      ok: status < 400,
      status,
      json: async () => {
        if (body === undefined) throw new SyntaxError('Sin contenido');
        return body;
      },
    } as Response;
  });
  globalThis.fetch = fetchMock as unknown as typeof fetch;

  const callsTo = (key: string) =>
    fetchMock.mock.calls
      .filter(([url, init]) => `${init?.method ?? 'GET'} ${url}` === key)
      .map(([, init]) => ({
        headers: init?.headers as Record<string, string>,
        body: init?.body ? JSON.parse(String(init.body)) : undefined,
      }));

  return { handlers, callsTo };
};
