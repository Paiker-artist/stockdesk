import { cn } from '@/lib/utils';

type BiTextProps = {
  en: string;
  ur: string;
  className?: string;
  urClassName?: string;
};

/** English on top, Urdu under it. */
export function BiStack({ en, ur, className, urClassName }: BiTextProps) {
  return (
    <span className={cn('flex w-full flex-col items-start gap-1', className)}>
      <span className="block leading-snug">{en}</span>
      <span dir="rtl" lang="ur" className={cn('urdu block leading-loose', urClassName)}>{ur}</span>
    </span>
  );
}

/** English then Urdu on one compact line (buttons, labels). */
export function BiLine({ en, ur, className, urClassName }: BiTextProps) {
  return (
    <span className={cn('inline-flex items-baseline gap-1.5 leading-none', className)}>
      <span>{en}</span>
      <span dir="rtl" lang="ur" className={cn('urdu-inline', urClassName)}>{ur}</span>
    </span>
  );
}

/** English on the left, Urdu on the right. */
export function BiRow({ en, ur, className, urClassName }: BiTextProps) {
  return (
    <span className={cn('flex w-full items-baseline justify-between gap-4', className)}>
      <span>{en}</span>
      <span dir="rtl" lang="ur" className={cn('urdu urdu-inline shrink-0 text-right', urClassName)}>{ur}</span>
    </span>
  );
}
