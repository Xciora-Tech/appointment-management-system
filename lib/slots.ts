/** Pure availability maths, in salon-local minutes of the day. */
export type Range = { start: number; end: number };
/** Atomic unit of the double-booking guard. All starts and lengths snap to it. */
export const UNIT = 5;

export const ceilUnit = (m: number) => Math.ceil(m / UNIT) * UNIT;
export const overlaps = (a: Range, b: Range) => a.start < b.end && b.start < a.end;

export function intersect(a: Range, b: Range): Range | null {
  const r = { start: Math.max(a.start, b.start), end: Math.min(a.end, b.end) };
  return r.start < r.end ? r : null;
}

/** Total chair time. The last service's buffer blocks the chair but may run past closing. */
export function visitLength(lines: { durationMin: number; bufferMin: number }[]) {
  const busy = ceilUnit(lines.reduce((s, l) => s + l.durationMin + l.bufferMin, 0));
  const service = busy - ceilUnit(lines.at(-1)?.bufferMin ?? 0);
  return { service, busy };
}

export function freeStarts(opts: {
  open: Range;
  taken: Range[]; // breaks, bookings, blocks, holds
  service: number;
  busy: number;
  step: number;
  earliest?: number;
}) {
  const out: number[] = [];
  for (let start = ceilUnit(opts.open.start); start + opts.service <= opts.open.end; start += opts.step) {
    if (start < (opts.earliest ?? 0)) continue;
    const range = { start, end: start + opts.busy };
    if (!opts.taken.some((t) => overlaps(range, t))) out.push(start);
  }
  return out;
}
