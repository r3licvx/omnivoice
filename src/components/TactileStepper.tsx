import { Minus, Plus } from 'lucide-react';

interface TactileStepperProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  unit: string;
  decimals?: number;
  onChange: (next: number) => void;
  compact?: boolean;
}

export function TactileStepper({
  label,
  value,
  min,
  max,
  step,
  unit,
  decimals = 1,
  onChange,
  compact = false,
}: TactileStepperProps) {
  const canDecrement = value - step >= min - 1e-6;
  const canIncrement = value + step <= max + 1e-6;

  const update = (delta: number) => {
    const raw = value + delta;
    const clamped = Math.max(min, Math.min(max, raw));
    const rounded = Number(clamped.toFixed(decimals));
    onChange(rounded);
  };

  return (
    <div className="flex items-center justify-between gap-3">
      <span className="text-xs font-medium text-zinc-400 whitespace-nowrap">
        {label}
      </span>

      <div className="inline-flex items-center gap-1 rounded-xl border border-white/[0.09] bg-[#090A0F] p-1">
        <button
          type="button"
          onClick={() => update(-step)}
          disabled={!canDecrement}
          aria-label={`Decrease ${label}`}
          className={`flex items-center justify-center rounded-lg border border-white/[0.07] bg-[#14151E] text-zinc-200 transition-all hover:border-indigo-500/40 hover:text-white active:scale-95 disabled:cursor-not-allowed disabled:opacity-35 touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
            compact ? 'h-9 w-9' : 'h-10 w-10'
          }`}
        >
          <Minus className="h-3.5 w-3.5" />
        </button>

        <span
          className={`text-center font-mono text-xs font-semibold tabular-nums text-zinc-100 select-none ${
            compact ? 'min-w-[54px]' : 'min-w-[60px]'
          }`}
        >
          {value.toFixed(decimals)}
          {unit}
        </span>

        <button
          type="button"
          onClick={() => update(step)}
          disabled={!canIncrement}
          aria-label={`Increase ${label}`}
          className={`flex items-center justify-center rounded-lg border border-white/[0.07] bg-[#14151E] text-zinc-200 transition-all hover:border-indigo-500/40 hover:text-white active:scale-95 disabled:cursor-not-allowed disabled:opacity-35 touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
            compact ? 'h-9 w-9' : 'h-10 w-10'
          }`}
        >
          <Plus className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}
