import { detectBrand, digitsOf, isExpired, passesLuhn } from './card';
import type { CardData, Details } from './types';

export type FormValues = CardData & Details;
export type FormErrors = Partial<Record<keyof FormValues, string>>;

type Rule = (value: string) => string | false;

const hasLength = (value: string, min: number, max: number): boolean =>
  value.trim().length >= min && value.trim().length <= max;

const RULES: Record<keyof FormValues, Rule> = {
  number: (value) =>
    (digitsOf(value).length < 16 && 'Escribe los 16 dígitos de la tarjeta') ||
    (!detectBrand(value) && 'Solo aceptamos Visa y Mastercard') ||
    (!passesLuhn(value) && 'Revisa el número, no es válido'),
  holder: (value) => !hasLength(value, 5, 60) && 'Escribe el nombre como aparece en la tarjeta',
  expiry: (value) =>
    (!/^(0[1-9]|1[0-2])\/\d{2}$/.test(value) && 'Usa el formato MM/AA') ||
    (isExpired(value) && 'La tarjeta está vencida'),
  cvc: (value) => !/^\d{3}$/.test(value) && 'Son 3 dígitos',
  fullName: (value) => !hasLength(value, 3, 120) && 'Escribe tu nombre completo',
  email: (value) =>
    (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value.trim()) || value.length > 254) &&
    'Escribe un correo válido',
  phone: (value) =>
    !/^\+?\d{7,15}$/.test(value.replace(/[\s()-]/g, '')) && 'Escribe un teléfono válido',
  addressLine: (value) => !hasLength(value, 5, 160) && 'Escribe la dirección completa',
  city: (value) => !hasLength(value, 2, 80) && 'Escribe la ciudad',
  region: (value) => !hasLength(value, 2, 80) && 'Escribe el departamento',
  postalCode: (value) =>
    value.trim() !== '' && !/^\d{4,10}$/.test(value.trim()) && 'Usa entre 4 y 10 dígitos',
  notes: (value) => value.length > 200 && 'Máximo 200 caracteres',
};

export const validateField = (name: keyof FormValues, value: string): string | undefined =>
  RULES[name](value) || undefined;

export const validateForm = (values: FormValues): FormErrors => {
  const names = Object.keys(RULES) as (keyof FormValues)[];
  return Object.fromEntries(
    names
      .map((name) => [name, validateField(name, values[name])] as const)
      .filter(([, error]) => error),
  );
};
