import type { CardBrand } from './types';

const BRAND_PATTERNS: Record<CardBrand, RegExp> = {
  VISA: /^4/,
  MASTERCARD: /^(5[1-5]|222[1-9]|22[3-9]|2[3-6]|27[01]|2720)/,
};

export const digitsOf = (value: string): string => value.replace(/\D/g, '');

export const detectBrand = (number: string): CardBrand | null => {
  const digits = digitsOf(number);
  const brands = Object.keys(BRAND_PATTERNS) as CardBrand[];
  return brands.find((brand) => BRAND_PATTERNS[brand].test(digits)) ?? null;
};

export const passesLuhn = (number: string): boolean => {
  const sum = [...digitsOf(number)].reverse().reduce((total, digit, index) => {
    const value = Number(digit) * (index % 2 === 0 ? 1 : 2);
    return total + (value > 9 ? value - 9 : value);
  }, 0);
  return sum > 0 && sum % 10 === 0;
};

export const formatCardNumber = (value: string): string =>
  digitsOf(value)
    .slice(0, 16)
    .replace(/(\d{4})(?=\d)/g, '$1 ');

export const formatExpiry = (value: string): string => {
  const digits = digitsOf(value).slice(0, 4);
  return digits.length > 2 ? `${digits.slice(0, 2)}/${digits.slice(2)}` : digits;
};

export const isExpired = (expiry: string, now = new Date()): boolean => {
  const [month, year] = expiry.split('/').map(Number);
  return new Date(2000 + (year ?? 0), month ?? 0, 1) <= now;
};
