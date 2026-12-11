/**
 * Price and period formatting (English, overridable through labels).
 */
import type { Offer, PricingPhase, PurchaseUILabels } from './types.js';

const UNITS: Record<string, [string, string]> = {
  D: ['day', 'days'],
  W: ['week', 'weeks'],
  M: ['month', 'months'],
  Y: ['year', 'years'],
};

/** Parse an ISO 8601 duration like "P1M" or "P3D" */
export function parsePeriod(iso?: string): { count: number; unit: string } | undefined {
  const m = iso?.match(/^P(\d+)([DWMY])$/);
  return m ? { count: parseInt(m[1], 10), unit: m[2] } : undefined;
}

/** "1 month", "3 days" */
export function formatDuration(iso?: string, multiplier = 1): string {
  const p = parsePeriod(iso);
  if (!p) return iso ?? '';
  let count = p.count * multiplier;
  let unit = p.unit;
  if (unit === 'D' && count % 7 === 0) { count /= 7; unit = 'W'; }
  if (unit === 'M' && count % 12 === 0) { count /= 12; unit = 'Y'; }
  const [one, many] = UNITS[unit];
  return count === 1 ? `1 ${one}` : `${count} ${many}`;
}

/** "/month", "/3 months" */
export function formatPer(iso?: string): string {
  const p = parsePeriod(iso);
  if (!p) return '';
  const [one] = UNITS[p.unit];
  return p.count === 1 ? `/${one}` : `/${formatDuration(iso)}`;
}

function isFree(phase: PricingPhase): boolean {
  return phase.paymentMode === 'FreeTrial' || phase.priceMicros === 0;
}

/** Human description of one pricing phase: "$9.99/month", "1 week free", "$0.99/week for 3 weeks" */
export function formatPhase(phase: PricingPhase, labels: Pick<PurchaseUILabels, 'free'>): string {
  const cycles = phase.recurrenceMode === 'FINITE_RECURRING' ? (phase.billingCycles ?? 1) : 1;
  if (isFree(phase)) return `${formatDuration(phase.billingPeriod, cycles)} ${labels.free}`.trim();
  if (phase.recurrenceMode === 'INFINITE_RECURRING') return `${phase.price}${formatPer(phase.billingPeriod)}`;
  if (phase.recurrenceMode === 'FINITE_RECURRING') {
    return `${phase.price}${formatPer(phase.billingPeriod)} for ${formatDuration(phase.billingPeriod, cycles)}`;
  }
  return phase.billingPeriod ? `${phase.price} for ${formatDuration(phase.billingPeriod)}` : phase.price;
}

/** The phase that repeats forever (the "real" price), or the last phase */
export function mainPhase(offer?: Offer): PricingPhase | undefined {
  if (!offer?.pricingPhases.length) return undefined;
  return offer.pricingPhases.find(p => p.recurrenceMode === 'INFINITE_RECURRING')
    ?? offer.pricingPhases[offer.pricingPhases.length - 1];
}

/** Intro phases description: "1 week free, then" (empty when no intro) */
export function formatIntro(offer: Offer | undefined, labels: Pick<PurchaseUILabels, 'free' | 'then'>): string {
  if (!offer) return '';
  const main = mainPhase(offer);
  const intro = offer.pricingPhases.filter(p => p !== main);
  if (!intro.length) return '';
  return intro.map(p => formatPhase(p, labels)).join(', ') + `, ${labels.then}`;
}

export function formatDate(ms?: number): string {
  if (!ms) return '';
  return new Date(ms).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
}
