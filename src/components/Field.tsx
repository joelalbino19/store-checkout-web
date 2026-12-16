import type { ComponentProps, ReactNode } from 'react';

interface FieldProps extends ComponentProps<'input'> {
  label: string;
  name: string;
  error?: string;
  adornment?: ReactNode;
}

export const Field = ({ label, name, error, adornment, className = '', ...props }: FieldProps) => (
  <div className={className}>
    <label htmlFor={name} className="mb-1.5 block text-sm font-medium">
      {label}
    </label>
    <div className="relative">
      <input
        id={name}
        name={name}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${name}-error` : undefined}
        className="h-12 w-full rounded-xl border border-transparent bg-field px-4 text-base outline-none transition placeholder:text-muted/70 focus:border-ink focus:bg-white aria-invalid:border-danger"
        {...props}
      />
      {adornment && (
        <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center gap-1">
          {adornment}
        </span>
      )}
    </div>
    {error && (
      <p id={`${name}-error`} className="mt-1.5 text-sm text-danger">
        {error}
      </p>
    )}
  </div>
);
