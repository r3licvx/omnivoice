import { Minus, Plus } from 'lucide-react';

interface TactileStepperProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  unit?: string;
  precision?: number;
  onChange: (next: number) => void;
  compact?: boolean;
}

export function TactileStepper({
  label,
  value,
  min,
  max,
  step,
  unit = 'x',
  precision = 1,
  onChange,
  compact = false,
}: TactileStepperProps) {
  const clamp = (n: number) => {
    const rounded = Math.round(n * 100) / 100;
    return Math.max(min, Math.min(max, rounded));
  };

  const canDecrease = value > min + 0.001;
  const canIncrease = value < max - 0.001;

  return (
    <div
      className={`flex items-center justify-between gap-3 ${
        compact ? '' : 'rounded-xl border border-white/[0.08] bg-[#0B0C13] px-3 py-2'
      }`}
    >
      <span className="text-xs font-medium text-zinc-400 whitespace-nowrap">
        {label}
      </span>

      <div className="flex items-center gap-2 touch-manipulation">
        <button
          type="button"
          onClick={() => onChange(clamp(value - step))}
          disabled={!canDecrease}
          aria-label={`Decrease ${label}`}
          className="flex h-10 w-10 touch-manipulation items-center justify-center rounded-xl border border-white/[0.1] bg-[#161722] text-zinc-200 transition-all hover:border-indigo-400/50 hover:text-white active:scale-95 disabled:cursor-not-allowed disabled:opacity-35 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
        >
          <Minus className="h-3.5 w-3.5" />
        </button>

        <span className="min-w-[54px] text-center font-mono text-xs font-semibold tabular-nums text-zinc-100">
          {value.toFixed(precision)}
          {unit}
        </span>

        <button
          type="button"
          onClick={() => onChange(clamp(value + step))}
          disabled={!canIncrease}
          aria-label={`Increase ${label}`}
          className="flex h-10 w-10 touch-manipulation items-center justify-center rounded-xl border border-white/[0.1] bg-[#161722] text-zinc-200 transition-all hover:border-indigo-400/50 hover:text-white active:scale-95 disabled:cursor-not-allowed disabled:opacity-35 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
        >
          <Plus className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}
