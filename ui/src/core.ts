/**
 * Framework-agnostic core: wraps a CdvPurchase.Store, computes immutable
 * snapshots of the subscription state, and exposes the actions used by the UI.
 *
 * No React here, so the same core can back other UI layers later.
 */
import type {
  IError, Offer, Product, PurchaseUIConfig, PurchaseUIEvents, PurchaseUILabels,
  PurchaseUISnapshot, Store, SubscriptionProduct, EntitlementLabel,
} from './types.js';

/** CdvPurchase.ErrorCode.PAYMENT_CANCELLED (not imported: no runtime dependency on the plugin) */
const PAYMENT_CANCELLED = 6777006;
/** CdvPurchase.ErrorCode.VERIFICATION_FAILED */
const VERIFICATION_FAILED = 6777017;

const IN_PROGRESS_STATES = ['initiated', 'pending', 'approved'];

export const defaultLabels: PurchaseUILabels = {
  title: 'Choose your plan',
  currentSubscription: 'Your subscription',
  close: 'Close',
  back: 'Back',
  includes: 'Includes',
  billingOptions: 'Billing options',
  subscribe: 'Subscribe',
  currentPlan: 'Current plan',
  changePlan: 'Change plan',
  processing: 'Processing…',
  restore: 'Restore purchases',
  restoring: 'Restoring…',
  terms: 'Terms & conditions',
  manageSubscription: 'Manage subscription',
  noSubscription: 'No active subscription',
  loading: 'Loading…',
  noProducts: 'No subscription available right now.',
  active: 'Active',
  renewsOn: 'Renews on',
  expiresOn: 'Expires on',
  free: 'free',
  then: 'then',
};

type Listener<T> = (value: T) => void;

const EMPTY_SNAPSHOT: PurchaseUISnapshot = {
  initialized: false,
  ready: false,
  products: [],
  entitlements: [],
  pending: false,
  restoring: false,
  visible: false,
};

export class PurchaseUIController {

  private config?: PurchaseUIConfig;
  private snapshot: PurchaseUISnapshot = EMPTY_SNAPSHOT;
  private listeners: Partial<Record<keyof PurchaseUIEvents, Set<Listener<any>>>> = {};
  private storeCallbacks: Array<(arg: any) => void> = [];
  private updateScheduled = false;

  // State not derived from the store
  private receiptsVerified = false;
  private visible = false;
  private restoring = false;
  private lastError?: IError;
  /** Products ordered in this session, waiting to become owned */
  private ordering = new Set<string>();
  /** Transactions that failed receipt validation: no longer shown as in progress */
  private unverifiedTransactions = new Set<string>();

  /** Configured labels merged with defaults */
  get labels(): PurchaseUILabels {
    return { ...defaultLabels, ...this.config?.labels };
  }

  get entitlementLabels(): Record<string, EntitlementLabel> {
    return this.config?.entitlementLabels ?? {};
  }

  get store(): Store | undefined {
    return this.config?.store;
  }

  /**
   * Register products, setup the purchase lifecycle and initialize the store.
   *
   * Resolves with the initialization errors (also reported through `lastError`).
   */
  async initialize(config: PurchaseUIConfig): Promise<IError[]> {
    if (this.config) {
      console.warn('[cdv-purchase-react-ui] initialize() called twice, ignoring.');
      return [];
    }
    this.config = config;
    const { store } = config;

    // 1. Products, on every requested platform
    const platformIds = config.platforms.map(p => (typeof p === 'string' ? p : p.platform));
    store.register(config.products.flatMap(p => platformIds.map(platform => ({
      id: p.id,
      type: (p.type ?? 'paid subscription') as CdvPurchase.ProductType,
      group: p.group ?? 'default',
      platform,
      ...(platform === 'test' ? p.test : undefined),
    }))) as CdvPurchase.IRegisterProduct[]);

    if (config.validator !== undefined) store.validator = config.validator;
    if (config.applicationUsername !== undefined) store.applicationUsername = config.applicationUsername;

    // 2. Events
    const update = () => this.scheduleUpdate();
    const onReceiptsVerified = () => { this.receiptsVerified = true; update(); };
    const onError = (error: IError) => this.handleError(error);
    const onApproved = (t: CdvPurchase.Transaction) => { if (this.config?.autoFinish !== false) t.verify(); update(); };
    const onVerified = (r: CdvPurchase.VerifiedReceipt) => { if (this.config?.autoFinish !== false) r.finish(); update(); };
    const onUnverified = (u: CdvPurchase.UnverifiedReceipt) => this.handleUnverified(u);
    this.storeCallbacks.push(update, onReceiptsVerified, onError, onApproved, onVerified, onUnverified);
    store.when()
      .productUpdated(update, 'cdvPurchaseUI_productUpdated')
      .receiptUpdated(update, 'cdvPurchaseUI_receiptUpdated')
      .initiated(update, 'cdvPurchaseUI_initiated')
      .pending(update, 'cdvPurchaseUI_pending')
      .approved(onApproved, 'cdvPurchaseUI_approved')
      .verified(onVerified, 'cdvPurchaseUI_verified')
      .unverified(onUnverified, 'cdvPurchaseUI_unverified')
      .finished(update, 'cdvPurchaseUI_finished')
      .receiptsVerified(onReceiptsVerified, 'cdvPurchaseUI_receiptsVerified');
    store.error(onError);

    this.snapshot = { ...this.snapshot, initialized: true };
    this.emit('change', this.snapshot);

    // 3. Initialize
    const errors = await store.initialize(config.platforms);
    errors.forEach(e => this.handleError(e));
    this.scheduleUpdate();
    return errors;
  }

  /**
   * Unregister store callbacks and reset state.
   *
   * Listeners (`on()`, hooks) are kept and notified of the reset, so the
   * controller can be initialized again (e.g. after logout).
   */
  destroy() {
    const store = this.config?.store;
    this.storeCallbacks.forEach(cb => store?.off(cb));
    this.storeCallbacks = [];
    this.config = undefined;
    this.receiptsVerified = this.visible = this.restoring = false;
    this.lastError = undefined;
    this.ordering.clear();
    this.unverifiedTransactions.clear();
    const hadEntitlements = this.snapshot.entitlements.length > 0;
    this.snapshot = EMPTY_SNAPSHOT;
    if (hadEntitlements) this.emit('entitlementsChange', []);
    this.emit('change', this.snapshot);
  }

  // ─── State ───────────────────────────────────────────────

  getSnapshot(): PurchaseUISnapshot {
    return this.snapshot;
  }

  /** true if an owned product unlocks this entitlement */
  checkEntitlement(entitlement: string): boolean {
    return this.snapshot.entitlements.includes(entitlement);
  }

  listEntitlements(): string[] {
    return this.snapshot.entitlements;
  }

  getActiveSubscription(): SubscriptionProduct | undefined {
    return this.snapshot.activeSubscription;
  }

  /** Subscribe to an event; returns the unsubscribe function. */
  on<K extends keyof PurchaseUIEvents>(event: K, listener: Listener<PurchaseUIEvents[K]>): () => void {
    const set = (this.listeners[event] ??= new Set());
    set.add(listener);
    return () => { set.delete(listener); };
  }

  // ─── Actions ─────────────────────────────────────────────

  presentSubscriptionView() { this.setLocal(() => { this.visible = true; }); }
  dismissSubscriptionView() { this.setLocal(() => { this.visible = false; }); }
  clearError() { this.setLocal(() => { this.lastError = undefined; }); }

  /** Purchase an offer. Resolves when the store flow ends (not when the purchase is verified). */
  async order(offer: Offer): Promise<IError | undefined> {
    this.lastError = undefined;
    this.ordering.add(offer.productId);
    this.scheduleUpdate();
    const error = await offer.order();
    if (error) this.ordering.delete(offer.productId); // reported through store.error()
    this.scheduleUpdate();
    return error;
  }

  async restorePurchases(): Promise<IError | undefined> {
    const store = this.config?.store;
    if (!store) return;
    this.setLocal(() => { this.restoring = true; });
    try {
      const error = await store.restorePurchases();
      if (error) this.handleError(error);
      return error;
    }
    finally {
      this.setLocal(() => { this.restoring = false; });
    }
  }

  /** Open the platform's subscription management screen. */
  async manageSubscriptions(): Promise<IError | undefined> {
    const platform = this.snapshot.activeSubscription?.product?.platform;
    return this.config?.store.manageSubscriptions(platform);
  }

  // ─── Internals ───────────────────────────────────────────

  private handleError(error: IError) {
    if (error.code === PAYMENT_CANCELLED) return;
    this.lastError = error;
    this.emit('error', error);
    this.scheduleUpdate();
  }

  /**
   * Receipt validation failed: the transaction stays "approved" in the store,
   * so stop counting it as in progress. Report the error for purchases made
   * in this session (failures at startup, e.g. expired subscriptions, are not errors).
   */
  private handleUnverified({ receipt, payload }: CdvPurchase.UnverifiedReceipt) {
    let productId: string | undefined;
    for (const transaction of receipt.transactions) {
      this.unverifiedTransactions.add(transaction.transactionId);
      for (const p of transaction.products) {
        if (this.ordering.delete(p.id)) productId = p.id;
      }
    }
    if (productId === undefined) return this.scheduleUpdate();
    this.handleError({
      isError: true,
      code: payload.code ?? VERIFICATION_FAILED,
      message: payload.message || 'Purchase verification failed',
      platform: receipt.platform,
      productId,
    });
  }

  private setLocal(fn: () => void) {
    fn();
    this.scheduleUpdate();
  }

  /** Coalesce the many store events into a single snapshot update. */
  private scheduleUpdate() {
    if (this.updateScheduled) return;
    this.updateScheduled = true;
    Promise.resolve().then(() => {
      this.updateScheduled = false;
      this.update();
    });
  }

  private update() {
    const config = this.config;
    if (!config) return;
    const store = config.store;
    const previous = this.snapshot;

    const products: SubscriptionProduct[] = config.products.map(pc => {
      const product: Product | undefined =
        store.products.find(p => p.id === pc.id && p.offers.length > 0)
        ?? store.products.find(p => p.id === pc.id);
      const ref = product ?? { id: pc.id };
      const owned = store.owned(ref);
      const local = product ? store.findInLocalReceipts(product) : undefined;
      const verified = product ? store.findInVerifiedReceipts(product) : undefined;
      const pending = !!local && IN_PROGRESS_STATES.includes(local.state)
        && !this.unverifiedTransactions.has(local.transactionId);
      const expiryDate = verified?.expiryDate ?? local?.expirationDate?.getTime();
      const renewalIntent = verified?.renewalIntent ?? local?.renewalIntent;
      return {
        id: pc.id,
        product,
        entitlements: pc.entitlements ?? [],
        owned,
        pending,
        expiryDate,
        willRenew: renewalIntent === undefined ? undefined : renewalIntent === 'Renew',
      };
    });
    if (config.sortProducts !== false) {
      products.sort((a, b) => a.entitlements.length - b.entitlements.length);
    }

    const ownedProducts = products.filter(p => p.owned);
    const activeSubscription = ownedProducts
      .slice()
      .sort((a, b) => b.entitlements.length - a.entitlements.length)[0];
    const entitlements = Array.from(new Set(ownedProducts.flatMap(p => p.entitlements))).sort();

    this.snapshot = {
      initialized: true,
      ready: this.receiptsVerified,
      products,
      activeSubscription,
      entitlements,
      pending: products.some(p => p.pending),
      restoring: this.restoring,
      visible: this.visible,
      lastError: this.lastError,
    };

    // Purchases started in this session, now complete
    for (const p of products) {
      if (this.ordering.has(p.id) && p.owned && !p.pending) {
        this.ordering.delete(p.id);
        this.visible = false;
        this.snapshot = { ...this.snapshot, visible: false };
        this.emit('purchaseComplete', p);
      }
    }
    if (previous.entitlements.join('\n') !== entitlements.join('\n')) {
      this.emit('entitlementsChange', entitlements);
    }
    this.emit('change', this.snapshot);
  }

  private emit<K extends keyof PurchaseUIEvents>(event: K, value: PurchaseUIEvents[K]) {
    this.listeners[event]?.forEach(listener => {
      try { listener(value); }
      catch (err) { console.error(`[cdv-purchase-react-ui] "${event}" listener failed`, err); }
    });
  }
}

/**
 * Default controller instance, used by the hooks and components.
 *
 * @example
 * PurchaseUI.initialize({ store, platforms: ['test'], products: [...] });
 * if (PurchaseUI.checkEntitlement('premium')) { ... }
 * PurchaseUI.presentSubscriptionView();
 */
export const PurchaseUI = new PurchaseUIController();
