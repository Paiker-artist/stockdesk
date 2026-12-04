import { Droplets, Wrench } from 'lucide-react';

export default function ItemGlyph({ className = 'h-12 w-12' }: { className?: string }) {
  return (
    <div className="relative text-primary/70">
      <Wrench className={className} strokeWidth={1.75} />
      <Droplets className="absolute -bottom-1 -right-1 h-5 w-5 text-accent" strokeWidth={2.25} />
    </div>
  );
}
