import type { AccountRole } from './types';

export const ROLE_NAMES: Record<AccountRole, string> = {
  CUSTOMER: 'Cliente',
  PREMIUM: 'Premium',
  ADMIN: 'Administrador',
};

export const DEMO_ACCOUNTS = [
  {
    role: 'CUSTOMER',
    email: 'cliente@nodo.test',
    password: 'Cliente-2026',
    benefit: 'Compra y consulta sus compras',
  },
  {
    role: 'PREMIUM',
    email: 'premium@nodo.test',
    password: 'Premium-2026',
    benefit: 'Compra con envío gratis',
  },
  {
    role: 'ADMIN',
    email: 'admin@nodo.test',
    password: 'Admin-2026',
    benefit: 'Compra y ve las compras de todos',
  },
] as const;
