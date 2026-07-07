const nf = new Intl.NumberFormat('hu-HU', { maximumFractionDigits: 2 });
const nf4 = new Intl.NumberFormat('hu-HU', { maximumFractionDigits: 4 });

export function fmt(value: number | null | undefined, suffix = ''): string {
  if (value === null || value === undefined || Number.isNaN(value)) return '–';
  return nf.format(value) + suffix;
}

export function fmtHa(value: number | null | undefined): string {
  if (value === null || value === undefined || Number.isNaN(value)) return '–';
  return `${nf4.format(value)} ha`;
}

export function fmtFt(value: number | null | undefined): string {
  if (value === null || value === undefined || Number.isNaN(value)) return '–';
  return `${nf.format(value)} Ft`;
}

export function fmtDate(value: string | null | undefined): string {
  if (!value) return '–';
  return new Date(value).toLocaleDateString('hu-HU');
}

/** Round to a sane number of decimals for quantities. */
export function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

export function round4(value: number): number {
  return Math.round(value * 10000) / 10000;
}

/** Next worksheet identifier, e.g. ML-26-000004 */
export function nextIdentifier(existingCount: number): string {
  const yy = String(new Date().getFullYear()).slice(-2);
  return `ML-${yy}-${String(existingCount + 1).padStart(6, '0')}`;
}
