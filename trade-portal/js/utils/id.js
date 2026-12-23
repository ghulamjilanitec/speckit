/** Unique reference number generation with collision checking. */
export function randomSegment(length = 6) {
  const max = Math.pow(10, length);
  const n = Math.floor(Math.random() * max);
  return String(n).padStart(length, '0');
}
export function year() { return new Date().getFullYear(); }
export function generateReference(prefix, existingNumbers, length = 6) {
  const used = new Set((existingNumbers || []).map(String));
  for (let attempt = 0; attempt < 40; attempt++) {
    const candidate = `${prefix}-${year()}-${randomSegment(length)}`;
    if (!used.has(candidate)) return candidate;
  }
  // Deterministic fallback using timestampTail + incrementing attempt
  const base = Date.now().toString().slice(-length).padStart(length, '0');
  let suffix = Number(base);
  while (used.has(`${prefix}-${year()}-${String(suffix).padStart(length, '0')}`)) suffix++;
  return `${prefix}-${year()}-${String(suffix).padStart(length, '0')}`;
}
export function uid(prefix = 'rec') {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID().slice(0, 12)}`;
  }
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}
