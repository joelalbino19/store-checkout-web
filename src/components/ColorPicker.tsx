import type { Product } from '../domain/types';

interface ColorPickerProps {
  options: Product[];
  selectedId: string;
  onSelect: (id: string) => void;
}

export const ColorPicker = ({ options, selectedId, onSelect }: ColorPickerProps) => (
  <div role="group" aria-label="Color" className="grid grid-cols-2 gap-2.5">
    {options.map(({ id, color, availableUnits, bestSeller }) => (
      <button
        key={id}
        type="button"
        aria-pressed={id === selectedId}
        onClick={() => onSelect(id)}
        className="flex items-center gap-3 rounded-xl border border-line px-3 py-2.5 text-left text-sm transition hover:border-ink/50 aria-pressed:border-ink aria-pressed:ring-1 aria-pressed:ring-ink"
      >
        <span
          className="size-7 shrink-0 rounded-full border border-ink/15"
          style={{ backgroundColor: color.hex }}
          aria-hidden="true"
        />
        <span className="min-w-0">
          <span className="block font-semibold">{color.name}</span>
          <span className="block text-muted">
            {availableUnits === 0 ? 'Agotado' : `${availableUnits} disponibles`}
          </span>
          {bestSeller && <span className="block font-medium text-[#1b6b45]">Más vendido</span>}
        </span>
      </button>
    ))}
  </div>
);
