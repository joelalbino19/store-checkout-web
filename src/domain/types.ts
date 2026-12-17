export type AccountRole = 'CUSTOMER' | 'PREMIUM' | 'ADMIN';

export interface Account {
  id: string;
  email: string;
  fullName: string;
  role: AccountRole;
}

export interface Credentials {
  email: string;
  password: string;
}

export interface Product {
  id: string;
  model: string;
  name: string;
  description: string;
  color: { name: string; hex: string };
  bestSeller: boolean;
  imageUrl: string;
  priceInCents: number;
  availableUnits: number;
}

export interface CustomerData {
  fullName: string;
  email: string;
  phone: string;
}

export interface DeliveryAddress {
  addressLine: string;
  city: string;
  region: string;
  postalCode: string;
  notes: string;
}

export type Details = CustomerData & DeliveryAddress;

export interface CardData {
  number: string;
  holder: string;
  expiry: string;
  cvc: string;
}

export type CardBrand = 'VISA' | 'MASTERCARD';

export interface TokenizedCard {
  token: string;
  brand: CardBrand;
  lastFour: string;
  installments: number;
}

export interface Consent {
  token: string;
  permalink: string;
}

export interface CheckoutSetup {
  fees: { baseFeeInCents: number; deliveryFeeInCents: number };
  payment: {
    publicKey: string;
    tokenizationUrl: string;
    terms: Consent;
    personalData: Consent;
  };
}

export type TransactionStatus = 'PENDING' | 'APPROVED' | 'DECLINED' | 'VOIDED' | 'ERROR';

export interface Purchase {
  id: string;
  status: TransactionStatus;
  quantity: number;
  totalInCents: number;
  createdAt: string;
  buyerName: string | null;
  product: Product;
}

export interface Transaction {
  id: string;
  status: TransactionStatus;
  statusMessage: string | null;
  paymentStarted: boolean;
  quantity: number;
  amounts: {
    productInCents: number;
    baseFeeInCents: number;
    deliveryFeeInCents: number;
    totalInCents: number;
    currency: string;
  };
  card: { brand: string | null; lastFour: string | null };
  product: Product;
}
