import { Search, X } from 'lucide-react';
import { Input } from '@/components/ui/input';

type ItemSearchProps = {
  value: string;
  onChange: (value: string) => void;
};

export default function ItemSearch({ value, onChange }: ItemSearchProps) {
  return (
    <div className="relative">
      <Search className="pointer-events-none absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground" />
      <Input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        dir="auto"
        autoComplete="off"
        autoCorrect="off"
        spellCheck={false}
        placeholder="Search English or Urdu / تلاش"
        className="h-14 rounded-2xl pl-11 pr-12 text-lg"
      />
      {value ? (
        <button
          type="button"
          onClick={() => onChange('')}
          className="absolute right-2 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full text-muted-foreground"
          aria-label="Clear search"
        >
          <X className="h-5 w-5" />
        </button>
      ) : null}
    </div>
  );
}
