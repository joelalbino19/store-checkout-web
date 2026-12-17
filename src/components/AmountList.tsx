import { formatMoney } from '../domain/money';

interface AmountListProps {
  product: number;
  baseFee: number;
  deliveryFee: number;
}

export const AmountList = ({ product, baseFee, deliveryFee }: AmountListProps) => {
  const rows = [
    ['Producto', product],
    ['Tarifa base', baseFee],
    ['Envío', deliveryFee],
  ] as const;

  return (
    <dl className="tabular-nums">
      {rows.map(([label, amount]) => (
        <div key={label} className="flex justify-between py-2 text-muted">
          <dt>{label}</dt>
          <dd>{amount === 0 ? 'Gratis' : formatMoney(amount)}</dd>
        </div>
      ))}
      <div className="mt-2 flex items-baseline justify-between border-t border-line pt-4 font-semibold">
        <dt>Total</dt>
        <dd className="font-display text-2xl">{formatMoney(product + baseFee + deliveryFee)}</dd>
      </div>
    </dl>
  );
};
