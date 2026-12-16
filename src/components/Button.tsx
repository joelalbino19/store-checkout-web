import type { ComponentProps } from 'react';

const VARIANTS = {
  primary: 'bg-ink text-white hover:bg-ink/85 disabled:bg-ink/35',
  secondary: 'border border-ink/20 hover:border-ink/50',
};

interface ButtonProps extends ComponentProps<'button'> {
  variant?: keyof typeof VARIANTS;
}

export const Button = ({ variant = 'primary', className = '', ...props }: ButtonProps) => (
  <button
    type="button"
    className={`flex min-h-14 items-center justify-center gap-2 rounded-full px-7 text-base font-semibold transition active:scale-[0.98] disabled:cursor-not-allowed disabled:active:scale-100 ${VARIANTS[variant]} ${className}`}
    {...props}
  />
);
