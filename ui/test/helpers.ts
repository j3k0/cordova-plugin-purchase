/**
 * Shared test helpers. Importing this file loads the plugin (www/store.js),
 * which defines the global `CdvPurchase` namespace in the jsdom window.
 */
import '../../www/store';
import type { PurchaseUIConfig } from '../src/types';

/** Poll until `check` returns a truthy value (the test adapter answers after ~500ms delays). */
export async function waitFor<T>(check: () => T, timeoutMs = 5000): Promise<NonNullable<T>> {
  const start = Date.now();
  for (;;) {
    const value = check();
    if (value) return value as NonNullable<T>;
    if (Date.now() - start > timeoutMs) throw new Error('waitFor: timed out');
    await new Promise(r => setTimeout(r, 25));
  }
}

/** Answer the test adapter's purchase prompt: "Y" buys, "E" fails, anything else cancels. */
export function answerPurchasePrompt(answer: string) {
  window.prompt = jest.fn(() => answer);
}

const { PaymentMode, RecurrenceMode, Platform } = CdvPurchase;

/** Three test-platform products, deliberately not sorted by entitlements. */
export function testConfig(): PurchaseUIConfig {
  return {
    store: CdvPurchase.store,
    platforms: [Platform.TEST],
    products: [
      {
        id: 'premium_monthly',
        entitlements: ['basic', 'premium'],
        test: {
          title: 'Premium',
          description: 'Premium features',
          pricing: [{
            price: '$0.00', currency: 'USD', priceMicros: 0, billingPeriod: 'P1W', billingCycles: 1,
            paymentMode: PaymentMode.FREE_TRIAL, recurrenceMode: RecurrenceMode.FINITE_RECURRING,
          }, {
            price: '$6.99', currency: 'USD', priceMicros: 6990000, billingPeriod: 'P1M',
            paymentMode: PaymentMode.PAY_AS_YOU_GO, recurrenceMode: RecurrenceMode.INFINITE_RECURRING,
          }],
        },
      },
      {
        id: 'basic_monthly',
        entitlements: ['basic'],
        test: { title: 'Basic', description: 'The essentials', pricing: { price: '$2.99', currency: 'USD', priceMicros: 2990000 } },
      },
      {
        id: 'pro_yearly',
        entitlements: ['basic', 'premium', 'pro'],
        test: {
          title: 'Pro',
          pricing: [{
            price: '$59.99', currency: 'USD', priceMicros: 59990000, billingPeriod: 'P1Y',
            paymentMode: PaymentMode.PAY_AS_YOU_GO, recurrenceMode: RecurrenceMode.INFINITE_RECURRING,
          }],
        },
      },
    ],
    entitlementLabels: {
      basic: { label: 'Basic Access' },
      premium: { label: 'Premium Access', detail: 'All premium features' },
    },
  };
}
