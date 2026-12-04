import { Minus, Plus } from 'lucide-react';
import { cn } from '@/lib/utils';

type QtyStepperProps = {
  value: number;
  min?: number;
  max?: number;
  step?: number;
  onChange: (next: number) => void;
  size?: 'md' | 'lg';
};

export default function QtyStepper({ value, min = 0, max, step = 1, onChange, size = 'lg' }: QtyStepperProps) {
  const big = size === 'lg';
  const btn = cn(
    'flex shrink-0 items-center justify-center rounded-xl bg-secondary text-foreground active:scale-95',
    big ? 'h-12 w-12' : 'h-10 w-10',
  );

  const clamp = (next: number) => {
    let n = next;
    if (!Number.isFinite(n)) n = min;
    n = Math.max(min, n);
    if (max !== undefined) n = Math.min(max, n);
    return n;
  };

  return (
    <div className="flex items-center gap-2">
      <button type="button" className={btn} onClick={() => onChange(clamp(value - step))} aria-label="Less">
        <Minus className={big ? 'h-6 w-6' : 'h-5 w-5'} />
      </button>
      <input
        type="number"
        inputMode="decimal"
        min={min}
        max={max}
        step={step}
        aria-label="Quantity"
        className={cn(
          'w-16 rounded-md border border-input bg-background text-center font-bold tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
          big ? 'h-12 text-2xl' : 'h-10 text-lg',
        )}
        value={Number.isFinite(value) ? value : ''}
        onChange={(e) => {
          const raw = e.target.value;
          if (raw === '') {
            onChange(min);
            return;
          }
          onChange(clamp(Number(raw)));
        }}
      />
      <button type="button" className={btn} onClick={() => onChange(clamp(value + step))} aria-label="More">
        <Plus className={big ? 'h-6 w-6' : 'h-5 w-5'} />
      </button>
    </div>
  );
}
