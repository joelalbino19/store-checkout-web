import type { CardBrand } from '../domain/types';

export const CardBrandMark = ({ brand }: { brand: CardBrand }) =>
  brand === 'VISA' ? (
    <svg viewBox="0 0 48 30" className="h-6 w-auto" role="img" aria-label="Visa">
      <rect width="48" height="30" rx="5" fill="#1a1f71" />
      <text
        x="24"
        y="20.5"
        textAnchor="middle"
        fill="#fff"
        fontFamily="Arial, sans-serif"
        fontSize="15"
        fontStyle="italic"
        fontWeight="700"
      >
        VISA
      </text>
    </svg>
  ) : (
    <svg viewBox="0 0 48 30" className="h-6 w-auto" role="img" aria-label="Mastercard">
      <rect width="48" height="30" rx="5" fill="#26262c" />
      <circle cx="19" cy="15" r="9" fill="#eb001b" />
      <circle cx="29" cy="15" r="9" fill="#f79e1b" />
      <path d="M24 7.5a9 9 0 0 1 0 15 9 9 0 0 1 0-15" fill="#ff5f00" />
    </svg>
  );
