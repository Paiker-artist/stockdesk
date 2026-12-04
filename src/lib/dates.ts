/** Shop clock is Pakistan Standard Time. IndexedDB stores a JS Date (UTC internally). */
export const SHOP_TZ = 'Asia/Karachi';

export function asDate(value: Date | string | number): Date {
  return value instanceof Date ? value : new Date(value);
}

export function formatShopDate(value: Date | string | number): string {
  return new Intl.DateTimeFormat('en-GB', {
    timeZone: SHOP_TZ,
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(asDate(value));
}

export function formatShopTime(value: Date | string | number): string {
  return new Intl.DateTimeFormat('en-GB', {
    timeZone: SHOP_TZ,
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  }).format(asDate(value));
}

export function formatShopDateTime(value: Date | string | number): string {
  return `${formatShopDate(value)} ${formatShopTime(value)}`;
}

export function shopYmd(value: Date | string | number = new Date()): string {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: SHOP_TZ,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(asDate(value));
  const pick = (type: string) => parts.find((p) => p.type === type)?.value ?? '';
  return `${pick('year')}${pick('month')}${pick('day')}`;
}
