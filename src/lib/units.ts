/** Common sanitary / hardware units. */
export const PRODUCT_UNITS = [
  { value: 'pcs', label: 'pcs — pieces' },
  { value: 'ft', label: 'ft — feet' },
  { value: 'm', label: 'm — meter' },
  { value: 'in', label: 'in — inch' },
  { value: 'kg', label: 'kg — kilogram' },
  { value: 'bag', label: 'bag' },
  { value: 'box', label: 'box' },
  { value: 'set', label: 'set' },
  { value: 'pair', label: 'pair' },
  { value: 'coil', label: 'coil' },
  { value: 'roll', label: 'roll' },
] as const;

export const OTHER_UNIT = '__other__';

export function isKnownUnit(unit: string): boolean {
  return PRODUCT_UNITS.some((item) => item.value === unit);
}
