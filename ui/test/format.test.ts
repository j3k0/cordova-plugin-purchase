import '../../www/store';
import { formatDuration, formatIntro, formatPer, formatPhase, mainPhase, parsePeriod } from '../src/format';
import { defaultLabels } from '../src/core';

const { PaymentMode, RecurrenceMode } = CdvPurchase;

const monthly: CdvPurchase.PricingPhase = {
  price: '$6.99', currency: 'USD', priceMicros: 6990000, billingPeriod: 'P1M',
  paymentMode: PaymentMode.PAY_AS_YOU_GO, recurrenceMode: RecurrenceMode.INFINITE_RECURRING,
};
const freeWeek: CdvPurchase.PricingPhase = {
  price: '$0.00', currency: 'USD', priceMicros: 0, billingPeriod: 'P1W', billingCycles: 1,
  paymentMode: PaymentMode.FREE_TRIAL, recurrenceMode: RecurrenceMode.FINITE_RECURRING,
};
const offer = (phases: CdvPurchase.PricingPhase[]) => ({ pricingPhases: phases } as CdvPurchase.Offer);

describe('format', () => {
  test('parsePeriod', () => {
    expect(parsePeriod('P3M')).toEqual({ count: 3, unit: 'M' });
    expect(parsePeriod('nope')).toBeUndefined();
    expect(parsePeriod(undefined)).toBeUndefined();
  });

  test('formatDuration normalizes days to weeks and months to years', () => {
    expect(formatDuration('P1M')).toBe('1 month');
    expect(formatDuration('P3M')).toBe('3 months');
    expect(formatDuration('P7D')).toBe('1 week');
    expect(formatDuration('P3D')).toBe('3 days');
    expect(formatDuration('P12M')).toBe('1 year');
    expect(formatDuration('P1W', 3)).toBe('3 weeks');
  });

  test('formatPer', () => {
    expect(formatPer('P1M')).toBe('/month');
    expect(formatPer('P1Y')).toBe('/year');
    expect(formatPer('P3M')).toBe('/3 months');
    expect(formatPer(undefined)).toBe('');
  });

  test('formatPhase', () => {
    expect(formatPhase(monthly, defaultLabels)).toBe('$6.99/month');
    expect(formatPhase(freeWeek, defaultLabels)).toBe('1 week free');
    expect(formatPhase({ ...monthly, price: '$0.99', billingPeriod: 'P1W', billingCycles: 3, recurrenceMode: RecurrenceMode.FINITE_RECURRING }, defaultLabels))
      .toBe('$0.99/week for 3 weeks');
    expect(formatPhase({ ...monthly, billingPeriod: undefined, recurrenceMode: RecurrenceMode.NON_RECURRING }, defaultLabels)).toBe('$6.99');
  });

  test('mainPhase is the infinite phase, formatIntro describes the others', () => {
    expect(mainPhase(offer([freeWeek, monthly]))).toBe(monthly);
    expect(mainPhase(offer([]))).toBeUndefined();
    expect(formatIntro(offer([freeWeek, monthly]), defaultLabels)).toBe('1 week free, then');
    expect(formatIntro(offer([monthly]), defaultLabels)).toBe('');
  });
});
