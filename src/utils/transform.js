export function toFloatOrNull(v) {
  if (v === undefined || v === null) return null;
  const s = String(v).trim();
  if (s === '') return null;
  const n = Number(s);
  return Number.isNaN(n) ? null : n;
}

export function sqftToSqm(sqft) {
  const n = toFloatOrNull(sqft);
  if (n === null) return null;
  return Number((n * 0.092903).toFixed(3));
}

export function normalizeString(s) {
  if (s === undefined || s === null) return null;
  const t = String(s).trim();
  return t === '' ? null : t;
}

export function parseDateOrNull(s) {
  const t = normalizeString(s);
  if (!t) return null;
  const d = new Date(t);
  return isNaN(d.getTime()) ? null : d;
}
