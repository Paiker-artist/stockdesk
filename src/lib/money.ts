export const CURRENCY = 'Rs';

export function rs(n: number): string {
  const value = Number.isFinite(n) ? Math.round(n) : 0;
  return `Rs ${value.toLocaleString('en-PK')}`;
}
