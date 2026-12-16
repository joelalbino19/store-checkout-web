import { detectBrand, digitsOf } from '../domain/card';
import type {
  CardData,
  CheckoutSetup,
  CustomerData,
  DeliveryAddress,
  Product,
  TokenizedCard,
  Transaction,
} from '../domain/types';

const BASE_URL = '/api/v1';
const CONNECTION_ERROR = 'No pudimos conectarnos. Revisa tu conexión e intenta de nuevo.';
const UNEXPECTED_ERROR = 'Algo salió mal de nuestro lado. Intenta de nuevo en un momento.';
const CARD_ERROR = 'No pudimos validar la tarjeta. Revisa los datos e intenta de nuevo.';

interface ApiFailure {
  code?: string;
  message?: string;
}

const send = async (url: string, init?: RequestInit): Promise<Response> => {
  try {
    return await fetch(url, init);
  } catch {
    throw new Error(CONNECTION_ERROR);
  }
};

const request = async <T>(
  path: string,
  init: { method?: string; body?: object; headers?: Record<string, string> } = {},
): Promise<T> => {
  const response = await send(`${BASE_URL}${path}`, {
    method: init.method ?? 'GET',
    headers: { 'Content-Type': 'application/json', ...init.headers },
    body: init.body && JSON.stringify(init.body),
  });
  if (!response.ok) {
    const failure = (await response.json().catch(() => ({}))) as ApiFailure;
    throw new Error(failure.code && failure.message ? failure.message : UNEXPECTED_ERROR);
  }
  return response.json() as Promise<T>;
};

export const getProducts = () => request<Product[]>('/products');

export const getCheckoutSetup = () => request<CheckoutSetup>('/checkout/setup');

export const createCustomer = (customer: CustomerData) =>
  request<{ id: string }>('/customers', { method: 'POST', body: customer });

export interface NewTransaction {
  idempotencyKey: string;
  productId: string;
  customerId: string;
  quantity: number;
  delivery: DeliveryAddress;
}

export const createTransaction = ({ idempotencyKey, delivery, ...body }: NewTransaction) =>
  request<Transaction>('/transactions', {
    method: 'POST',
    headers: { 'Idempotency-Key': idempotencyKey },
    body: {
      ...body,
      delivery: {
        ...delivery,
        postalCode: delivery.postalCode || null,
        notes: delivery.notes || null,
      },
    },
  });

export const payTransaction = (
  id: string,
  card: TokenizedCard,
  { payment }: CheckoutSetup,
): Promise<Transaction> =>
  request(`/transactions/${id}/payment`, {
    method: 'POST',
    body: {
      cardToken: card.token,
      installments: card.installments,
      termsToken: payment.terms.token,
      personalDataToken: payment.personalData.token,
    },
  });

export const syncTransaction = (id: string) =>
  request<Transaction>(`/transactions/${id}/sync`, { method: 'POST' });

export const tokenizeCard = async (
  card: CardData,
  installments: number,
  { payment }: CheckoutSetup,
): Promise<TokenizedCard> => {
  const number = digitsOf(card.number);
  const [month, year] = card.expiry.split('/');
  const response = await send(payment.tokenizationUrl, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${payment.publicKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      number,
      cvc: card.cvc,
      exp_month: month,
      exp_year: year,
      card_holder: card.holder.trim(),
    }),
  });
  const brand = detectBrand(number);
  if (!response.ok || !brand) throw new Error(CARD_ERROR);
  const { data } = (await response.json()) as { data: { id: string } };
  return { token: data.id, brand, lastFour: number.slice(-4), installments };
};
