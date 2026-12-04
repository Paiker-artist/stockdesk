import NumberField from '@/components/NumberField';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import type { DiscountKind } from '@/lib/checkout';

type DiscountFieldProps = {
  kind: DiscountKind;
  value: number;
  onKindChange: (kind: DiscountKind) => void;
  onValueChange: (value: number) => void;
  rupeesOff: number;
};

export default function DiscountField({ kind, value, onKindChange, onValueChange, rupeesOff }: DiscountFieldProps) {
  return (
    <div>
      <div className="mb-2 grid grid-cols-2 gap-2">
        <Button
          type="button"
          variant={kind === 'nominal' ? 'default' : 'secondary'}
          className={cn('h-11 font-bold', kind !== 'nominal' && 'text-muted-foreground')}
          onClick={() => onKindChange('nominal')}
        >
          Rs
        </Button>
        <Button
          type="button"
          variant={kind === 'percentage' ? 'default' : 'secondary'}
          className={cn('h-11 font-bold', kind !== 'percentage' && 'text-muted-foreground')}
          onClick={() => onKindChange('percentage')}
        >
          %
        </Button>
      </div>
      <NumberField
        value={value}
        min={0}
        className="h-12 text-xl"
        onChange={(next) => onValueChange(kind === 'percentage' ? Math.min(100, next) : next)}
      />
      {kind === 'percentage' && rupeesOff > 0 && (
        <p className="mt-1 text-sm text-muted-foreground">= Rs {Math.round(rupeesOff).toLocaleString('en-PK')} off</p>
      )}
    </div>
  );
}
