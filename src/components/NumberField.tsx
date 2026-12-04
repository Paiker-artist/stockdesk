import { cn } from '@/lib/utils';

type NumberFieldProps = {
  value: number;
  onChange: (next: number) => void;
  min?: number;
  step?: number;
  className?: string;
};

export default function NumberField({ value, onChange, min = 0, step = 1, className }: NumberFieldProps) {
  return (
    <input
      type="number"
      inputMode="decimal"
      min={min}
      step={step}
      className={cn(
        'flex h-14 w-full rounded-md border border-input bg-background px-3 text-2xl font-bold ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
        className,
      )}
      value={Number.isFinite(value) ? value : ''}
      onChange={(e) => {
        const raw = e.target.value;
        if (raw === '') {
          onChange(min);
          return;
        }
        const next = Number(raw);
        if (!Number.isFinite(next)) return;
        onChange(Math.max(min, next));
      }}
    />
  );
}
