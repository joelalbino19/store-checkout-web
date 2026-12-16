interface QuantityStepperProps {
  value: number;
  max: number;
  onChange: (value: number) => void;
}

const STEP_BUTTON =
  'grid size-12 place-items-center rounded-full text-xl transition hover:bg-ink/10 disabled:opacity-30 disabled:hover:bg-transparent';

export const QuantityStepper = ({ value, max, onChange }: QuantityStepperProps) => (
  <div
    role="group"
    aria-label="Cantidad"
    className="flex h-14 shrink-0 items-center rounded-full border border-ink/20 px-1"
  >
    <button
      type="button"
      aria-label="Quitar una unidad"
      className={STEP_BUTTON}
      disabled={value <= 1}
      onClick={() => onChange(value - 1)}
    >
      −
    </button>
    <output className="w-6 text-center font-semibold tabular-nums">{value}</output>
    <button
      type="button"
      aria-label="Agregar una unidad"
      className={STEP_BUTTON}
      disabled={value >= max}
      onClick={() => onChange(value + 1)}
    >
      +
    </button>
  </div>
);
