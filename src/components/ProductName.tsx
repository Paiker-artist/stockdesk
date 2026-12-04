import { bilingualName } from '@/lib/product-names';
import { cn } from '@/lib/utils';

type ProductNameProps = {
  name?: string;
  nameUrdu?: string;
  productName?: string;
  productNameUrdu?: string;
  className?: string;
  compact?: boolean;
  full?: boolean;
};

export default function ProductName(props: ProductNameProps) {
  const { en, ur } = bilingualName(props);
  const clip = props.full ? '' : 'truncate';
  return (
    <span className={cn('flex w-full min-w-0 flex-col items-stretch', props.compact ? 'gap-1' : 'gap-1.5', props.className)}>
      {en ? (
        <span className={cn('block leading-snug', clip, 'font-semibold', props.compact && 'text-sm')}>{en}</span>
      ) : null}
      {ur ? (
        <span dir="rtl" lang="ur" className={cn('urdu block text-right leading-loose', clip, en ? 'text-sm font-normal' : 'font-semibold')}>
          {ur}
        </span>
      ) : null}
    </span>
  );
}
