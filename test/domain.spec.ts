import {
  detectBrand,
  formatCardNumber,
  formatExpiry,
  isExpired,
  passesLuhn,
} from '../src/domain/card';
import { formatMoney } from '../src/domain/money';
import { validateField, validateForm, type FormValues } from '../src/domain/validation';

const valid: FormValues = {
  number: '4242 4242 4242 4242',
  holder: 'Ana Gómez',
  expiry: '12/60',
  cvc: '123',
  fullName: 'Ana Gómez',
  email: 'ana@example.com',
  phone: '+57 300 123 4567',
  addressLine: 'Calle 93 # 11-27',
  city: 'Bogotá',
  region: 'Cundinamarca',
  postalCode: '',
  notes: '',
};

describe('card', () => {
  it.each([
    ['4242', 'VISA'],
    ['5555', 'MASTERCARD'],
    ['2221', 'MASTERCARD'],
    ['2720', 'MASTERCARD'],
    ['2220', null],
    ['2721', null],
    ['3782', null],
    ['', null],
  ])('detects the brand of %s', (number, brand) => {
    expect(detectBrand(number)).toBe(brand);
  });

  it('checks the Luhn digit', () => {
    expect(passesLuhn('5555 5555 5555 4444')).toBe(true);
    expect(passesLuhn('4242 4242 4242 4241')).toBe(false);
    expect(passesLuhn('0000 0000 0000 0000')).toBe(false);
  });

  it('formats while typing', () => {
    expect(formatCardNumber('42424242x4242424299')).toBe('4242 4242 4242 4242');
    expect(formatCardNumber('4242')).toBe('4242');
    expect(formatExpiry('0829')).toBe('08/29');
    expect(formatExpiry('08/')).toBe('08');
  });

  it('keeps a card valid until its month ends', () => {
    expect(isExpired('08/29', new Date(2029, 7, 31))).toBe(false);
    expect(isExpired('08/29', new Date(2029, 8, 1))).toBe(true);
  });
});

describe('money', () => {
  it('formats cents as Colombian pesos', () => {
    expect(formatMoney(28990000).replace(/\s/g, ' ')).toBe('$ 289.900');
  });
});

describe('validation', () => {
  it('accepts a complete form', () => {
    expect(validateForm(valid)).toEqual({});
  });

  it.each<[keyof FormValues, string, string]>([
    ['number', '4242', 'Escribe los 16 dígitos de la tarjeta'],
    ['number', '6011 1111 1111 1117', 'Solo aceptamos Visa y Mastercard'],
    ['number', '4242 4242 4242 4241', 'Revisa el número, no es válido'],
    ['holder', 'Ana', 'Escribe el nombre como aparece en la tarjeta'],
    ['expiry', '13/60', 'Usa el formato MM/AA'],
    ['expiry', '01/20', 'La tarjeta está vencida'],
    ['cvc', '12', 'Son 3 dígitos'],
    ['fullName', '  ', 'Escribe tu nombre completo'],
    ['email', 'ana@example', 'Escribe un correo válido'],
    ['phone', '123', 'Escribe un teléfono válido'],
    ['addressLine', 'C 1', 'Escribe la dirección completa'],
    ['city', 'B', 'Escribe la ciudad'],
    ['region', '', 'Escribe el departamento'],
    ['postalCode', '12', 'Usa entre 4 y 10 dígitos'],
    ['notes', 'x'.repeat(201), 'Máximo 200 caracteres'],
  ])('rejects %s with %j', (name, value, message) => {
    expect(validateField(name, value)).toBe(message);
    expect(validateForm({ ...valid, [name]: value })).toEqual({ [name]: message });
  });
});
