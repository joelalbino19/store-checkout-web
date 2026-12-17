import { useEffect } from 'react';
import { Button } from '../components/Button';
import { ProductImage } from '../components/ProductImage';
import { StoreHeader } from '../components/StoreHeader';
import { ROLE_NAMES } from '../domain/demo-accounts';
import { formatMoney } from '../domain/money';
import type { Account, TransactionStatus } from '../domain/types';
import { useScreenFocus } from '../hooks/use-screen-focus';
import { loadPurchases } from '../store/purchases-slice';
import { screenOpened } from '../store/session-slice';
import { useAppDispatch, useAppSelector } from '../store/store';

const STATUS: Record<TransactionStatus, { label: string; tone: string }> = {
  PENDING: { label: 'En proceso', tone: 'text-muted' },
  APPROVED: { label: 'Pagada', tone: 'text-[#1b6b45]' },
  DECLINED: { label: 'Rechazada', tone: 'text-danger' },
  VOIDED: { label: 'Anulada', tone: 'text-danger' },
  ERROR: { label: 'No completada', tone: 'text-danger' },
};

const formatDate = (date: string): string =>
  new Intl.DateTimeFormat('es-CO', {
    dateStyle: 'medium',
    timeStyle: 'short',
    hourCycle: 'h23',
  }).format(new Date(date));

export const PurchasesScreen = ({ account }: { account: Account }) => {
  const dispatch = useAppDispatch();
  const heading = useScreenFocus();
  const { items, status } = useAppSelector(({ purchases }) => purchases);
  const isAdmin = account.role === 'ADMIN';

  useEffect(() => {
    void dispatch(loadPurchases());
  }, [dispatch]);

  return (
    <div className="mx-auto min-h-dvh max-w-3xl px-5 pb-12">
      <StoreHeader />
      <main className="pt-6">
        <h1 ref={heading} tabIndex={-1} className="text-4xl font-bold tracking-tight">
          {isAdmin ? 'Compras de la tienda' : 'Mis compras'}
        </h1>
        <p className="mt-2 text-muted">
          {account.fullName} · Cuenta {ROLE_NAMES[account.role].toLowerCase()}
        </p>

        {status === 'loading' && (
          <p role="status" className="animate-pulse py-12 text-muted">
            Cargando compras…
          </p>
        )}
        {status === 'failed' && (
          <div role="alert" className="space-y-4 py-12">
            <p>No pudimos cargar las compras.</p>
            <Button onClick={() => void dispatch(loadPurchases())}>Reintentar</Button>
          </div>
        )}
        {status === 'ready' && items.length === 0 && (
          <div className="space-y-4 py-12">
            <p className="text-muted">Todavía no hay compras.</p>
            <Button onClick={() => dispatch(screenOpened('store'))}>Ver productos</Button>
          </div>
        )}

        <ul className="mt-6 divide-y divide-line">
          {items.map(({ id, product, quantity, totalInCents, createdAt, buyerName, ...item }) => (
            <li key={id} className="flex items-center gap-4 py-4">
              <ProductImage url={product.imageUrl} sizes="64px" className="size-16 shrink-0" />
              <div className="min-w-0 grow text-sm">
                <p className="text-base font-semibold">
                  {quantity} × {product.name}
                </p>
                <p className="text-muted">
                  {product.color.name} · {formatDate(createdAt)}
                </p>
                {isAdmin && buyerName && <p className="text-muted">Compró {buyerName}</p>}
              </div>
              <div className="shrink-0 text-right text-sm">
                <p className="font-semibold tabular-nums">{formatMoney(totalInCents)}</p>
                <p className={STATUS[item.status].tone}>{STATUS[item.status].label}</p>
              </div>
            </li>
          ))}
        </ul>
      </main>
    </div>
  );
};
