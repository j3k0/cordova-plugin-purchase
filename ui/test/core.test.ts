import { answerPurchasePrompt, testConfig, waitFor } from './helpers';
import { PurchaseUIController } from '../src/core';
import type { PurchaseUISnapshot, SubscriptionProduct } from '../src/types';

/**
 * One controller over the real store, on the test platform. The store is a
 * singleton (one per test file), so the tests run in order as one scenario.
 */
describe('PurchaseUIController', () => {
  const ui = new PurchaseUIController();
  const changes: PurchaseUISnapshot[] = [];
  const completed: SubscriptionProduct[] = [];
  const entitlementChanges: string[][] = [];
  const errors: CdvPurchase.IError[] = [];
  const product = (id: string) => ui.getSnapshot().products.find(p => p.id === id)!;
  const offerOf = (id: string) => product(id).product!.offers[0];

  beforeAll(async () => {
    ui.on('change', s => changes.push(s));
    ui.on('purchaseComplete', p => completed.push(p));
    ui.on('entitlementsChange', e => entitlementChanges.push(e));
    ui.on('error', e => errors.push(e));
    const initErrors = await ui.initialize(testConfig());
    expect(initErrors).toEqual([]);
  });

  afterAll(() => ui.destroy());

  test('loads the products, sorted by number of entitlements', async () => {
    await waitFor(() => ui.getSnapshot().ready);
    const snapshot = ui.getSnapshot();
    expect(snapshot.products.map(p => p.id)).toEqual(['basic_monthly', 'premium_monthly', 'pro_yearly']);
    expect(product('premium_monthly').product?.title).toBe('Premium');
    expect(offerOf('premium_monthly').pricingPhases).toHaveLength(2);
    expect(snapshot.products.every(p => !p.owned && !p.pending)).toBe(true);
    expect(snapshot.entitlements).toEqual([]);
    expect(snapshot.activeSubscription).toBeUndefined();
    expect(ui.checkEntitlement('basic')).toBe(false);
  });

  test('snapshots are immutable: a change produces a new object', async () => {
    const before = ui.getSnapshot();
    ui.presentSubscriptionView();
    await waitFor(() => ui.getSnapshot().visible);
    expect(ui.getSnapshot()).not.toBe(before);
    expect(before.visible).toBe(false);
    expect(changes.length).toBeGreaterThan(1);
  });

  test('a cancelled purchase is not an error', async () => {
    answerPurchasePrompt('N');
    const result = await ui.order(offerOf('basic_monthly'));
    expect(result?.code).toBe(CdvPurchase.ErrorCode.PAYMENT_CANCELLED);
    await new Promise(r => setTimeout(r, 50)); // let the snapshot update
    expect(ui.getSnapshot().pending).toBe(false);
    expect(ui.getSnapshot().lastError).toBeUndefined();
    expect(errors).toHaveLength(0);
    expect(product('basic_monthly').owned).toBe(false);
  });

  test('a failed purchase sets lastError, clearError() resets it', async () => {
    answerPurchasePrompt('E');
    await ui.order(offerOf('basic_monthly'));
    await waitFor(() => ui.getSnapshot().lastError);
    expect(ui.getSnapshot().lastError?.code).toBe(CdvPurchase.ErrorCode.PURCHASE);
    expect(errors).toHaveLength(1);
    ui.clearError();
    await waitFor(() => !ui.getSnapshot().lastError);
    expect(completed).toHaveLength(0);
  });

  test('a successful purchase unlocks entitlements and closes the view', async () => {
    answerPurchasePrompt('Y');
    expect(ui.getSnapshot().visible).toBe(true);
    await ui.order(offerOf('premium_monthly'));

    await waitFor(() => completed.length === 1);
    const snapshot = ui.getSnapshot();
    expect(completed[0].id).toBe('premium_monthly');
    expect(snapshot.visible).toBe(false);
    expect(snapshot.pending).toBe(false);
    expect(snapshot.entitlements).toEqual(['basic', 'premium']);
    expect(ui.checkEntitlement('premium')).toBe(true);
    expect(ui.checkEntitlement('pro')).toBe(false);
    expect(entitlementChanges[entitlementChanges.length - 1]).toEqual(['basic', 'premium']);

    const active = ui.getActiveSubscription();
    expect(active?.id).toBe('premium_monthly');
    expect(active?.expiryDate).toBeGreaterThan(Date.now());
    expect(active?.willRenew).toBe(true);
  });

  test('the purchase went through the pending state', () => {
    expect(changes.some(s => s.products.find(p => p.id === 'premium_monthly')?.pending)).toBe(true);
  });

  test('the active subscription is the owned product with the most entitlements', async () => {
    answerPurchasePrompt('Y');
    await ui.order(offerOf('pro_yearly'));
    await waitFor(() => completed.length === 2);
    expect(ui.getActiveSubscription()?.id).toBe('pro_yearly');
    expect(ui.listEntitlements()).toEqual(['basic', 'pro', 'premium'].sort());
  });

  test('purchaseComplete fires once per purchase, not on later updates', async () => {
    // Later snapshot updates (here: opening the view) don't re-trigger it for owned products.
    ui.presentSubscriptionView();
    await waitFor(() => ui.getSnapshot().visible);
    await new Promise(r => setTimeout(r, 600));
    expect(completed.map(p => p.id)).toEqual(['premium_monthly', 'pro_yearly']);
    expect(ui.getSnapshot().visible).toBe(true);
  });

  test('restorePurchases() toggles the restoring flag', async () => {
    const restoring: boolean[] = [];
    const off = ui.on('change', s => restoring.push(s.restoring));
    await ui.restorePurchases();
    await waitFor(() => !ui.getSnapshot().restoring);
    off();
    expect(restoring).toContain(true);
    expect(ui.getSnapshot().restoring).toBe(false);
  });

  test('initialize() twice is ignored', async () => {
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
    expect(await ui.initialize(testConfig())).toEqual([]);
    expect(warn).toHaveBeenCalled();
    warn.mockRestore();
  });

  test('a purchase that fails validation reports an error and is no longer pending', async () => {
    // The validator rejects the receipt: the transaction stays "approved" in the store.
    const verify = jest.spyOn(CdvPurchase.Test.Adapter, 'verify').mockImplementation((receipt, callback) => {
      setTimeout(() => callback({ receipt, payload: { ok: false, status: 400, code: 6778001 as CdvPurchase.ErrorCode, message: 'Invalid receipt' } }), 10);
    });
    try {
      answerPurchasePrompt('Y');
      await ui.order(offerOf('basic_monthly'));
      const error = await waitFor(() => ui.getSnapshot().lastError);
      expect(error.code).toBe(6778001);
      expect(error.message).toBe('Invalid receipt');
      expect(error.productId).toBe('basic_monthly');
      expect(errors[errors.length - 1]).toBe(error);
      await waitFor(() => !ui.getSnapshot().pending);
      expect(product('basic_monthly').pending).toBe(false);
      expect(completed.map(p => p.id)).toEqual(['premium_monthly', 'pro_yearly']);
      ui.clearError();
    }
    finally {
      verify.mockRestore();
    }
  });

  test('destroy() resets the state, notifies the listeners, then stops listening to the store', async () => {
    const count = changes.length;
    const entitlementCount = entitlementChanges.length;
    ui.destroy();
    expect(ui.getSnapshot().initialized).toBe(false);
    expect(ui.getSnapshot().products).toEqual([]);
    expect(ui.checkEntitlement('premium')).toBe(false);
    expect(changes.length).toBe(count + 1);
    expect(changes[changes.length - 1]).toBe(ui.getSnapshot());
    expect(entitlementChanges.slice(entitlementCount)).toEqual([[]]);
    ui.presentSubscriptionView(); // no config: no snapshot update, no event
    await new Promise(r => setTimeout(r, 50));
    expect(changes.length).toBe(count + 1);
  });

  test('initialize() again after destroy() updates the same listeners', async () => {
    await ui.initialize(testConfig());
    await waitFor(() => ui.getSnapshot().ready && ui.checkEntitlement('premium'));
    expect(changes[changes.length - 1]).toBe(ui.getSnapshot());
    expect(entitlementChanges[entitlementChanges.length - 1]).toEqual(['basic', 'premium', 'pro']);
  });
});
