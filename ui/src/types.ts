/**
 * Public types for cdv-purchase-react-ui.
 *
 * The library has NO runtime dependency on the plugin: the app passes its
 * `store` object (Capacitor: `import { store } from 'capacitor-plugin-cdv-purchase'`,
 * Cordova: `CdvPurchase.store`). Types come from the global `CdvPurchase`
 * namespace, declared by both `cordova-plugin-purchase/www/store.d.ts` and
 * `capacitor-plugin-cdv-purchase`.
 */

export type Store = CdvPurchase.Store;
export type Product = CdvPurchase.Product;
export type Offer = CdvPurchase.Offer;
export type PricingPhase = CdvPurchase.PricingPhase;
export type IError = CdvPurchase.IError;
export type PlatformId = CdvPurchase.Platform;

/** Platform list accepted by store.initialize() */
export type Platforms = NonNullable<Parameters<Store['initialize']>[0]>;

/** Subscription product types handled by the UI */
export type SubscriptionType = 'paid subscription' | 'non renewing subscription';

/** Test-adapter metadata, used only when registering on the "test" platform */
export interface TestProductMetadata {
  title?: string;
  description?: string;
  offerId?: string;
  pricing?: { price: string; currency: string; priceMicros: number } | PricingPhase[];
}

/** A subscription product the app sells. */
export interface ProductConfig {
  /** Product id, as registered on the stores */
  id: string;
  /** Defaults to 'paid subscription' */
  type?: SubscriptionType;
  /** Subscription group (products in a group replace each other). Defaults to 'default'. */
  group?: string;
  /** Entitlements (feature keys) unlocked by this product, e.g. ['basic', 'premium'] */
  entitlements?: string[];
  /** Mock product details, used on the test platform only (offline development) */
  test?: TestProductMetadata;
}

export interface EntitlementLabel {
  label: string;
  detail?: string;
}

/** User-facing strings. Override any of them with `labels` in the config. */
export interface PurchaseUILabels {
  title: string;
  currentSubscription: string;
  close: string;
  back: string;
  includes: string;
  billingOptions: string;
  subscribe: string;
  currentPlan: string;
  changePlan: string;
  processing: string;
  restore: string;
  restoring: string;
  terms: string;
  manageSubscription: string;
  noSubscription: string;
  loading: string;
  noProducts: string;
  active: string;
  renewsOn: string;
  expiresOn: string;
  free: string;
  then: string;
}

export interface PurchaseUIConfig {
  /** The plugin's store object */
  store: Store;
  /** Platforms to initialize, as accepted by store.initialize(). Use ['test'] for offline development. */
  platforms: Platforms;
  /** Subscription products */
  products: ProductConfig[];
  /**
   * Receipt validator, assigned to `store.validator`. For iaptic:
   * `new CdvPurchase.Iaptic({ appName, apiKey }).validator`.
   * Not needed on the test platform: test receipts are validated locally.
   */
  validator?: Store['validator'];
  /** Assigned to store.applicationUsername (links purchases to your user) */
  applicationUsername?: string;
  /** Labels for entitlement keys, used by the UI components */
  entitlementLabels?: Record<string, EntitlementLabel>;
  /** Override UI strings */
  labels?: Partial<PurchaseUILabels>;
  /** Sort products by number of entitlements, fewest first. Default: true */
  sortProducts?: boolean;
  /**
   * Let the library run the approved → verify → verified → finish lifecycle.
   * Default: true. Set to false if your app already registers these handlers.
   */
  autoFinish?: boolean;
}

/** A configured subscription product, with its live state */
export interface SubscriptionProduct {
  id: string;
  /** Store product, undefined until loaded (or if the store doesn't know it) */
  product?: Product;
  /** Entitlements configured for this product */
  entitlements: string[];
  /** True when owned (validated receipts if a validator is set, local receipts otherwise) */
  owned: boolean;
  /** True while a purchase of this product is in progress (approved, not finished yet) */
  pending: boolean;
  /** Expiry date (ms since epoch), when known */
  expiryDate?: number;
  /** true: renews, false: cancelled (expires at expiryDate), undefined: unknown */
  willRenew?: boolean;
}

/** Immutable snapshot of the purchase state, re-created on every change. */
export interface PurchaseUISnapshot {
  /** initialize() has been called */
  initialized: boolean;
  /** Store initialized and existing receipts verified: ownership is reliable */
  ready: boolean;
  /** Products, in display order */
  products: SubscriptionProduct[];
  /** The owned product with the most entitlements */
  activeSubscription?: SubscriptionProduct;
  /** Entitlements unlocked by owned products */
  entitlements: string[];
  /** A purchase is in progress */
  pending: boolean;
  /** restorePurchases() is running */
  restoring: boolean;
  /** The subscription view is presented */
  visible: boolean;
  /** Last error worth showing (cancellations are ignored) */
  lastError?: IError;
}

export type PurchaseUIEvents = {
  change: PurchaseUISnapshot;
  purchaseComplete: SubscriptionProduct;
  entitlementsChange: string[];
  error: IError;
};
