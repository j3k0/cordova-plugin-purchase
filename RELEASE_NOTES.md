# Release Notes - Cordova Plugin Purchase
## 13.21

### 13.21.0

#### (feat) `store.redeemCode()`: redeem an offer code and get the result (iOS)

`store.redeemCode()` opens Apple's offer code redemption sheet. The redeemed transaction arrives through the usual `approved` event, exactly like a purchase.

```ts
const error = await store.redeemCode();
if (error && error.code !== CdvPurchase.ErrorCode.PAYMENT_CANCELLED) {
  showMessage('Redemption failed: ' + error.message);
}
```

- **On iOS 27 and later**, the promise resolves with an error when the user cancels (`PAYMENT_CANCELLED`) or the redemption fails, and with `undefined` on success. This needs an app built with Xcode 27 (iOS 27 SDK).
- **On earlier iOS versions, or with an older Xcode**, the sheet opens as before and the promise resolves when it closes, without reporting cancel or errors.
- **Capacitor**: included, no extra step.
- **Cordova with StoreKit 2**: cancel and error reporting need `cordova-plugin-purchase-storekit2` 1.2.0 or later. With an older version, `store.redeemCode()` opens the sheet the old way.
- **Cordova with StoreKit 1**: the sheet opens the old way.

`AppleAppStore.Adapter.presentCodeRedemptionSheet()` is deprecated. It still works, with any version of `cordova-plugin-purchase-storekit2`, and ignores the result.

#### (fix) A second `Store` instance gets its own errors

`store.order()` and `store.register()` reported their errors to the global `CdvPurchase.store`, not to the store they were called on. This only matters if your app creates its own `new CdvPurchase.Store()`: its `error()` handlers now receive those errors. Apps using the global store are not affected.

#### (fix) Google Play: calls no longer hang when Play Billing can't reconnect

When the connection to Google Play dropped and the plugin's reconnect attempt failed, the pending call never answered: `store.order()`, `store.restorePurchases()`, product loading, `finish()` and `getStorefront()` could wait forever. They now fail with the billing error (for example `SERVICE_DISCONNECTED`). Same fix on Cordova and Capacitor. See [#1763](https://github.com/j3k0/cordova-plugin-purchase/issues/1763).

Also on Capacitor: a product load where one of the two queries (one-time products, subscriptions) failed never answered; it now fails like on Cordova. And `restorePurchases()` now resolves once the purchases are loaded, instead of right away.

#### (fix) Google Play: a half-failed purchase refresh no longer drops purchases

The plugin loads one-time purchases and subscriptions with two separate Google Play queries. When only one of them failed, the refresh was reported as a full success, and the purchases of the failed type were marked as removed (the user lost access until the next refresh).

Now the purchases of the type that loaded are still delivered, and the ones already known for the failed type are kept as they were. The partial failure is reported to `store.error()` with code `LOAD_RECEIPTS` and a message naming the failed type, and `restorePurchases()` still resolves without error. This error is reported on every partial refresh, including the automatic one when the app returns to the foreground (at most once per 24 hours): if your `store.error()` handler shows a message to the user, you may want to ignore `LOAD_RECEIPTS`. No other code change needed. See [#1764](https://github.com/j3k0/cordova-plugin-purchase/issues/1764).

#### (fix) Google Play: buying or consuming a product no longer drops the user's other purchases

After a purchase or a consumption, Google Play's update can list only the purchases that changed. The plugin treated every purchase missing from such an update as removed, so the user's other purchases (an active subscription, say) were marked as removed and stopped counting as owned until the next refresh.

Now only a full refresh of the purchases (at startup, with `store.restorePurchases()`, or the automatic refresh) can mark a purchase as removed. When it does, `receiptUpdated` now fires for that receipt, with its transaction in state `cancelled`; before, the removal happened silently. Same fix on Cordova and Capacitor. See [#1727](https://github.com/j3k0/cordova-plugin-purchase/pull/1727).

#### (fix) Android: a page reload no longer leaks a billing connection

Each time the app's web page reloaded (for example `location.reload()`, or live reload during development), the plugin opened a new connection to Google Play Billing without closing the previous one. Every leaked connection kept a Play Store service binding and a thread pool. The previous connection is now closed. Same fix on Cordova and Capacitor. See [#1755](https://github.com/j3k0/cordova-plugin-purchase/issues/1755).

#### (fix) Braintree: a customer ID is no longer sent for another user

After a Braintree payment was validated, the plugin stored the Braintree customer ID in `CdvPurchase.Braintree.customerId`, and `iaptic.braintreeClientTokenProvider` sent it with every client token request, whatever the current `applicationUsername`. When a user logged out and another one logged in during the same session, the new user's Drop-in was opened for the previous user's Braintree customer, showing that customer's saved payment methods. The ID was also kept forever once set, so a newer one from a later validation was ignored.

Customer IDs captured from validation responses are now kept per `applicationUsername`, and only sent for the user they belong to. A newer ID replaces the older one. No code change needed.

If your app sets `CdvPurchase.Braintree.customerId` itself, that value is still sent as-is: reset it when the user changes. `CdvPurchase.Braintree.getCustomerId(applicationUsername)` returns the ID that will be sent for a given user.

Also, since November 2026, iaptic honors `customerId` only when the client token is requested with your app's **Secret Key** — that is, by your own backend, using a custom `clientTokenProvider`. With the Public Key (including the default validator flow and `iaptic.braintreeClientTokenProvider`) the request still succeeds, but the returned client token is not customer-scoped: the Braintree payment form shows no saved payment methods. If your app offers saved Braintree payment methods, request the client token from your backend with the Secret Key and pass it to the plugin with your own `clientTokenProvider`.

Also, `iaptic.braintreeClientTokenProvider` no longer logs the client token, and `appName` and `apiKey` are URL-encoded in requests to iaptic. See [#1751](https://github.com/j3k0/cordova-plugin-purchase/issues/1751).

#### (fix) iOS: a failed restore says why

With the Capacitor plugin, `store.restorePurchases()` on iOS returned the same error for every failure, with code `0` and the message "Restore purchases failed". A user tapping Cancel on the App Store sign-in looked like a network error ([#1726](https://github.com/j3k0/cordova-plugin-purchase/issues/1726)).

- The error code now says what happened. **Cancel now comes back as `PAYMENT_CANCELLED`**, so you can skip the error message in that case. A network failure is `CLOUD_SERVICE_NETWORK_CONNECTION_FAILED`, anything else `UNKNOWN`. The Cordova StoreKit 1 plugin already returned these codes.
- The message includes the reason from StoreKit, for example `Restore purchases failed: <StoreKit message>`, on Capacitor and on the Cordova StoreKit 1 plugin.

`store.restorePurchases()` doesn't change otherwise: it still resolves with an error instead of rejecting.

#### (fix) Google Play: purchases of products Google Play didn't return are validated again

Google Play doesn't return inactive products when the plugin loads them, but users who bought one keep renewing it. For those purchases, `transaction.verify()` sent nothing to the validator and fired neither `verified` nor `unverified`, so the app kept the old expiry date ([#1729](https://github.com/j3k0/cordova-plugin-purchase/issues/1729)). `transaction.finish()` failed the same way, with "unknown product".

- The plugin now uses the type from `store.register()` when Google Play didn't return the product. Keep registering your old products and their renewals reach your validator. No other code change needed.
- When the plugin can't build a validation request at all (on any platform, for example a product that was never registered), it logs a warning and fires `unverified` with `VERIFICATION_FAILED` and `transient: true`, instead of doing nothing. On Google Play, a purchase of a product you never registered keeps failing the same way until you add it with `store.register()`.

#### (fix) A failed setup no longer looks like a success

When a platform failed to set up, the plugin still marked its adapter as ready, and calling `store.initialize()` again returned an empty error list without doing anything. Both looked like a working store ([#1720](https://github.com/j3k0/cordova-plugin-purchase/issues/1720), [#1721](https://github.com/j3k0/cordova-plugin-purchase/issues/1721)).

- A platform whose setup fails is no longer marked ready (`store.getAdapter(platform).ready` stays `false`). The store treats it like a platform that isn't available: `store.restorePurchases()` skips it, `store.order()` returns `PAYMENT_NOT_ALLOWED`, `store.manageSubscriptions()` and `store.manageBilling()` return a `SETUP` error, and `store.getStorefront()` returns `undefined`. Setup failures this applies to: a blocked Play Store (`STORE_BLOCKED`), iOS with the Cordova StoreKit 1 plugin on a device that can't make payments (Screen Time restrictions), a missing native plugin, iOS older than 15 with Capacitor, and an iaptic-js SDK that isn't loaded. Before, purchases already failed in these cases; on the restricted iOS device, `store.manageSubscriptions()` and `store.manageBilling()` used to open the App Store page anyway.
- Google Play setup errors that are retried (for example `SERVICE_DISCONNECTED`, see 13.20.1) are not affected: `store.initialize()` still waits for the retry, and the platform is ready once setup succeeds.
- Calling `store.initialize()` more than once still initializes the plugin only once, but later calls now return the result of the first call, including its errors, instead of `[]`. If the first call is still running, later calls wait for it.

`store.ready()` and `store.isReady` don't change: the ready callbacks still fire once `store.initialize()` is done, even when a platform failed.

#### Companion plugin compatibility

**StoreKit 2 Plugin**: `cordova-plugin-purchase-storekit2` **1.2.0** adds the native `redeemCode` used by `store.redeemCode()` for cancel and error reporting on iOS 27+. Older versions keep working: `store.redeemCode()` and `presentCodeRedemptionSheet()` open the sheet the old way. **Braintree Plugin** and **Apple Pay Plugin**: no version bump required.

## 13.20

### 13.20.1

#### (fix) Own validation server: answers without `transaction` are accepted again, and rejected answers say why

This only matters if you run your own receipt validation server (not iaptic). Since 13.16.0, the plugin rejected a successful answer (`ok: true`) as `BAD_RESPONSE` unless `data.id` was a string and `data.transaction` an object. Servers that didn't send them, which worked until 13.15.x, saw purchases never get verified: `verified` didn't fire, `store.owned()` stayed `false`, transactions weren't finished, and after a few retries `unverified` fired with the message "Validator responded with invalid data".

`data.transaction` is optional again: when it's missing or not an object, `receipt.nativeTransactions` is empty (the original value stays in `receipt.raw.transaction`). The Braintree adapter no longer fails on `transaction: null`.

`data.id` is still required, because the plugin keeps one verified receipt per `id`. Without it, the receipts of a platform replace each other: on Google Play, where each purchase is its own receipt, validating one purchase removed the others from `store.verifiedReceipts`. If your server doesn't send `id`, send back the `id` it received in the request.

The `BAD_RESPONSE` message, also logged as a warning, now names the problem, for example `Validator responded with invalid data: "data.id" must be a string, got undefined`.

#### (fix) Google Play: a failed setup is retried until the Play Store answers

When the billing setup failed for a reason other than a blocked Play Store (for example `SERVICE_DISCONNECTED`), the adapter reported `Init failed` and scheduled a retry, but the retry called `initialize()` again, which only returned the pending initialization. The setup never ran a second time, so `store.initialize()` never resolved and the store stayed not ready until the app restarted. The retry now runs the native setup again, with the usual growing delay (5s, 10s, 20s, ... up to 2 minutes) and right away when the device comes back online. The Capacitor bridge registers its plugin listeners only once, so a retried setup doesn't deliver purchase updates twice. Each failed setup attempt now emits a store error (`SETUP`), up to every 2 minutes while Google Play is unavailable, instead of a single error.

#### (fix) Renewed purchases no longer look expired in local receipts

`store.findInLocalReceipts()` is documented to return the latest transaction for a product, but it returned the oldest one. When a product had several transactions on the device (for example a subscription whose first period had expired), the plugin judged it from the expired one: `canPurchase` was `true` for an active subscriber, and without a receipt validator `store.owned()` was `false`. The newest transaction (by `purchaseDate`) is now used; undated, in-flight transactions still take precedence. With a validator, `store.owned()` was not affected. No code change needed. See [#1746](https://github.com/j3k0/cordova-plugin-purchase/pull/1746), based on [#1727](https://github.com/j3k0/cordova-plugin-purchase/pull/1727) by @tiguven.

#### (fix) Braintree: `iaptic.braintreeClientTokenProvider` sends the right `applicationUsername`

When requesting a Braintree client token, the provider read `applicationUsername` from the global `CdvPurchase.store` instead of the store passed to `new CdvPurchase.Iaptic(config, store)`. For apps that pass their own store instance, the request now carries the right `applicationUsername` (used by iaptic for logging only; the client token was not affected). Apps using the global store (the default) are not affected. No code change needed. See [#1747](https://github.com/j3k0/cordova-plugin-purchase/pull/1747).

### 13.20.0

#### (changed) `unverified`: `BAD_RESPONSE` and `VERIFICATION_FAILED` are now reported as `transient: true`

When the validator responds with data the plugin cannot read (`BAD_RESPONSE`), the `transient` flag of the `unverified` event is now `true`, matching the plugin's own decision to retry such answers. Same for `VERIFICATION_FAILED`, fired when the plugin throws while processing the validator's answer. Until 13.19.x both were `false`, which made a validator fault look like a definitive answer about the receipt: an app reacting to `transient: false` by revoking access could lock out a paying user for a server-side hiccup. `transient: true` means "no verdict on the receipt", the same rule as before for the other transient cases (server errors, timeouts, no network). Apps that check `payload.code === BAD_RESPONSE` (or `VERIFICATION_FAILED`) to keep access can drop that check. An invalid receipt is unchanged: the validator rejects it with its own error code, still `transient: false`.

#### (feat) The vendored `IapticJS` types are generated from iaptic-js, add `onAccessTokenChange()` and `Utils.storage*`

The copy of iaptic-js's type declarations shipped by the plugin had drifted from the library more than once; it is now generated from the published package, with the plugin's historical contract kept. Declared types are unchanged except for additions that exist at runtime from iaptic-js 1.0.4: `IapticStripe.onAccessTokenChange(callback)` and `Utils.storageGetJson/storageGetString/storageSetJson/storageSetString/storageRemove`.

One trade-off to know: fields the iaptic server can omit (`purchaseDate`, `expirationDate`, `currency`, `amountMicros`, ...) remain declared **required**, as they have always been. App code that reads a purchase's fields should still handle them being absent at runtime (the plugin's own IapticJS adapter does).

#### (feat) `VerifiedReceipt.cache` tells cached answers from store-confirmed ones

When the store (Apple, Google, ...) is unreachable, the iaptic validator can answer with the last successful validation of the same receipt, instead of an error (subscriptions only, confirmed within the last 7 days, not past expiry). The answer is a normal success: `verified` fires, with `receipt.cache` set:

```ts
store.when().verified((receipt) => {
    if (receipt.cache) {
        // { source: 'last-verified', reason: 'store_unreachable', lastConfirmedAt: '2026-10-19T10:00:00.000Z' }
        // Same content as the last store-confirmed validation.
        // The plugin doesn't re-validate on its own: call receipt.sourceReceipt.verify() to check again later.
    }
});
```

`receipt.cache` is `undefined` when the store confirmed the receipt during the validation. Nothing in the plugin reads it: it doesn't trigger a new validation, so it's up to your app to call `receipt.sourceReceipt.verify()` later if you want a store-confirmed answer. `receipt.warning` carries a human-readable version of the same information.

Nothing else changes: ownership still ends at the purchase's `expiryDate`, and a new successful validation replaces the whole content of the verified receipt (no merge), which is safe because the server always answers with the whole receipt.

What to expect during an outage:

- **Mid-session:** a validation error fires `unverified` (`transient: true`) but `store.verifiedReceipts` stays untouched, so `store.owned()` keeps its answer until `expiryDate`.
- **Cold start:** `store.verifiedReceipts` is kept in memory only, so with a validator configured nothing is owned until a validation succeeds. For apps that accept caching entitlements on the device, enable `OfflineEntitlements` (v13.18+) and use `store.owned(id) || offline.isOwned(id)`. The plugin doesn't persist anything by default.
- **Never-verified or mixed receipts** (subscription plus consumable) are not answered from the cache: they fail with `CONNECTION_FAILED` (6778002), which is `transient: true`. Keep the access you already granted and retry later.

#### (fix) Capacitor iOS (StoreKit 2): pay-up-front offers report payment mode `"UpFront"`

With StoreKit 2, the Capacitor iOS plugin reported pay-up-front introductory offers and discounts with payment mode `"PayUpFront"` instead of `"UpFront"`. In your app, the pricing phase's `paymentMode` didn't match `CdvPurchase.PaymentMode.UP_FRONT`, and the iaptic validator received a value it didn't recognise (`introPricePaymentMode`, `discounts[].paymentMode`). It is now `"UpFront"`, the value the StoreKit 1 bridge and the server use. If your code checks for `"PayUpFront"`, compare with `PaymentMode.UP_FRONT` instead. Cordova apps using StoreKit 2 get the same fix in `cordova-plugin-purchase-storekit2` 1.0.6. See [#1740](https://github.com/j3k0/cordova-plugin-purchase/pull/1740).

#### (fix) IapticJS (Stripe): a missing purchase date no longer becomes `Invalid Date`

When the iaptic server omits a purchase's `purchaseDate`, `transaction.purchaseDate` is now `undefined` instead of an `Invalid Date`, as `expirationDate` and `lastRenewalDate` already were. Check it before calling date methods on it. When a pricing phase has no currency, its formatted `price` is now an empty string. See [#1741](https://github.com/j3k0/cordova-plugin-purchase/pull/1741).

## 13.19

### 13.19.1

#### (feat) Capacitor iOS: `isAcknowledged` tells already-finished transactions apart

StoreKit 2 re-reports finished non-consumables and non-renewing subscriptions as `approved` at every app launch. The Capacitor plugin now sends `isFinished` on restored transactions (compared against `Transaction.unfinished`), surfaced as `transaction.isAcknowledged` — the same flag Google Play uses. `finish()` also sets it to `true`.

Use it to skip already-delivered purchases without keeping your own list of processed ids:

```typescript
store.when().approved((transaction) => {
  if (transaction.isAcknowledged) return transaction.finish(); // already delivered
  deliverToServer(transaction).then(() => transaction.finish());
});
```

`isAcknowledged` is `false` for transactions you haven't finished yet, and becomes `true` once you call `finish()`. Keeping server-side fulfillment idempotent on the transaction id is still good practice: an app killed between delivery and `finish()` gets the transaction again, unfinished. The flag is only set by the Capacitor build on iOS. See [#1714](https://github.com/j3k0/cordova-plugin-purchase/issues/1714).

#### (fix) Retry receipt validation on temporary failures

Since v13, a single failed validation request (no network, timeout, server error) ended validation for the session: the transaction stayed unfinished until the next app launch. Older versions retried; v13 now does again.

When validation fails for a temporary reason (the `transient` cases below, or a malformed response from the validator), the plugin retries with a growing delay (5s, 10s, 20s, ...), and right away when the device comes back online. After 4 failed attempts, it gives up and fires `unverified` as before. Definitive answers from the validator (invalid receipt, expired, ...) are not retried.

So `unverified` with `transient: true` now means "failed several times in a row", and you won't see it for every network blip.

### 13.19.0

#### (feat) `unverified` events say whether the failure is temporary

`UnverifiedReceipt` has a new `transient` flag. It's `true` when validation failed because the validator, or the store behind it, couldn't be reached. In that case the receipt may well be valid. It's `false` when the validator gave a definitive answer.

Use it so that an outage (yours, the validator's, Apple's or Google's, or just a bad network) doesn't lock your paying users out:

```ts
store.when().unverified(({ receipt, payload, transient }) => {
    if (transient) {
        // Temporary failure: keep the access you already granted, retry later.
        return;
    }
    // Definitive answer (invalid receipt, expired, ...): update access.
});
```

| `transient` | Validator answer |
|---|---|
| `true` | HTTP 5xx (from the transport, or as `payload.status` in the response body), `CONNECTION_FAILED` (6778002), request timeout, no network, unreadable response |
| `false` | Everything else: HTTP 400 `INVALID_PAYLOAD`, 401/403, 410, 419 expired, malformed success response (`BAD_RESPONSE`) |

The semantics of `unverified` don't change: it still fires on every failed validation, and `store.owned()` and `store.verifiedReceipts` behave as before. The field is optional in the type definition, so existing TypeScript code compiles unchanged.

The plugin still doesn't store subscription state on the device. On a transient failure, your server's database stays the source of truth. `OfflineEntitlements` remains an opt-in for apps that accept weaker security in exchange for convenience.

#### (fix) Capacitor iOS: unfinished transactions no longer lost when JS starts slowly

The StoreKit 2 transaction observer started when the native plugin loaded, before any JavaScript listener existed. Transactions delivered in that window were marked as processed but their events were dropped, so they stayed unfinished for the whole session. The observer now starts at the end of `store.initialize()`, and unfinished transactions (consumables included) are re-emitted once JavaScript is listening. Native state shared between the observer and plugin calls is now serialized on the main thread. See [#1714](https://github.com/j3k0/cordova-plugin-purchase/issues/1714).

The Capacitor README also documents a behavior change for apps moving from the Cordova build (StoreKit 1) to the Capacitor build (StoreKit 2): at launch, `approved` fires for current entitlements, including transactions you already finished. Make fulfillment idempotent on the transaction id.

#### (fix) Capacitor: TypeScript consumers compile again

`www/store.d.ts` referenced `iaptic-js-types.d.ts`, which wasn't included in the `capacitor-plugin-cdv-purchase` package, causing TS6053/TS2503 errors. The file is now shipped. See [#1716](https://github.com/j3k0/cordova-plugin-purchase/issues/1716).

#### (fix) iaptic-js: `ProductType` spells `'non consumable'`

The vendored type declaration for the iaptic-js global listed `'non_consumable'`, which the iaptic server doesn't accept. It now uses `'non consumable'`, matching `CdvPurchase.ProductType.NON_CONSUMABLE`.

## 13.18

### 13.18.0

#### (feat) OfflineEntitlements — answer "is this product owned?" when the device is offline

New `CdvPurchase.OfflineEntitlements` helper class persists a subset of `VerifiedPurchase` to device storage on each `verified` event, reloads it at app launch, and answers `isOwned()` when the device is offline or has just restarted without connectivity. Phase 1 — unsigned cache (no JWT, no crypto, no server changes).

`store.owned()` itself is unchanged — it still checks the in-memory verified and local receipts. `OfflineEntitlements` adds a **parallel** check against a persisted cache, so you can combine both:

```ts
const offline = new CdvPurchase.OfflineEntitlements(store, {
    gracePeriodMs: 30 * 24 * 60 * 60 * 1000, // 30 days
    onExpiredOffline: 'readonly',
    detectClockRollback: true,
});

await offline.ready();

function isUserPremium(): boolean {
    return store.owned('premium') || offline.isOwned('premium');
}
```

Use `find()` to retrieve the persisted entitlement details — expiry date, renewal intent, last renewal date, etc. — without digging into local storage by hand:

```ts
const entitlement = offline.find('premium');
if (entitlement?.expiryDate) {
    const daysLeft = Math.ceil((entitlement.expiryDate - Date.now()) / 86400000);
    showRenewalBanner(daysLeft);
}
```

Options:

- `storage` — pluggable `OfflineStorageAdapter` (defaults to a `localStorage` wrapper). For long-offline deployments (weeks without connectivity), pass a file-based or secure-storage adapter — `localStorage` can be evicted by the WebView under storage pressure.
- `gracePeriodMs` — grace window after a subscription's `expiryDate` during which it's still considered owned (default 30 days).
- `onExpiredOffline` — behavior when the grace period has elapsed and the device is still offline: `'readonly'` keeps granting access (default), `'deny'` revokes it.
- `detectClockRollback` — if `true`, deny access when the persisted `lastSeenTimestamp` is in the future relative to `now` (clock tampering).

Events (`offline.onEvent(event => ...)`) fire on `grace`, `readonly`, `clock_rollback`, `entitlement_missing`, and `expired` transitions, deduplicated per `productId`.

`offline.clear()` removes all persisted entitlements (for user logout).

#### Companion plugin compatibility

**StoreKit 2 Plugin**, **Braintree Plugin** and **Apple Pay Plugin** are unaffected — `OfflineEntitlements` is a TypeScript-only helper with no native code, no version bump required.

## 13.17

### 13.17.2

#### (android) Prevent crashes when the Google Play BillingClient disconnects mid-flow

The purchase flow could crash with a null `PendingIntent` (or an NPE on `mBillingClient`) when the billing service disconnected between the connection-state check and the actual operation — the `mIsServiceConnected` flag reported "ready" while the underlying `BillingClient` was not ([#1710](https://github.com/j3k0/cordova-plugin-purchase/issues/1710)). Two corrections in `PurchasePlugin`:

- **`executeServiceRequest()` now checks `mBillingClient.isReady()` in addition to the flag.** When the two are out of sync it resets the flag and forces a reconnect, instead of proceeding against a dead client.
- **`initiatePurchaseFlow()` re-validates inside the UI-thread lambda.** It re-checks activity validity (`isFinishing`/`isDestroyed`) and BillingClient readiness at launch time, since conditions can change during the reconnection delay.

A follow-up ([#1711](https://github.com/j3k0/cordova-plugin-purchase/pull/1711)) adds `mBillingClient != null` guards at both call sites — defensive, since `mBillingClient` is initialised in `onCreate` and never nulled in practice.

#### Companion plugin compatibility

**StoreKit 2 Plugin**, **Braintree Plugin** and **Apple Pay Plugin** are unaffected — the changes are Android / Google Play only, no version bump required.

### 13.17.1

#### (fix) Device info from `@capacitor/device` now sent to receipt validator

When `cordova-plugin-device` is not installed — typical in Capacitor apps — the plugin previously sent no device information to the receipt validator. It now falls back to `@capacitor/device` via `window.Capacitor.Plugins.Device`, so the validator receives device info regardless of which device plugin is available ([#1708](https://github.com/j3k0/cordova-plugin-purchase/issues/1708)).

#### (fix) Fraud fingerprint manufacturer field was overwritten instead of appended

The fraud fingerprint construction used `=` instead of `+=` when adding the device manufacturer, so only the manufacturer was stored — discarding the model and other preceding fields. The fingerprint now correctly combines model and manufacturer as intended.

### 13.17.0

#### (android) Google Play Billing Library 9

The Android plugins (Cordova and Capacitor) now build against Google Play Billing Library **9.0.0** (up from 8.3.0). A new `androidx.core:core:1.9.0` dependency is pulled in, required by GPBL v9's blocked-store detection.

#### (android) New error code: `ErrorCode.STORE_BLOCKED`

On some devices the Play Store is blocked from making purchases — OEM "kids mode" launchers, parental controls, or enterprise device policies. GPBL v9 reports this condition as `BILLING_UNAVAILABLE` with a "Play Store is blocked" debug message; the plugin now detects it and surfaces a dedicated error code, `ErrorCode.STORE_BLOCKED` (6777033):

- **During initialization** — the adapter reports `STORE_BLOCKED` and stops, instead of entering the endless `SETUP`-error retry loop. The condition won't clear on its own, so retrying was just noise.
- **During `order()`** — the purchase fails immediately with `STORE_BLOCKED`.

Listen for it with the global error handler to show an appropriate message to the user:

```ts
store.error(err => {
  if (err.code === CdvPurchase.ErrorCode.STORE_BLOCKED) {
    // Purchases are blocked on this device (kids mode, parental
    // controls or enterprise policy) — hide or disable the shop.
  }
});
```

#### Companion plugin compatibility

**StoreKit 2 Plugin**, **Braintree Plugin** and **Apple Pay Plugin** are unaffected — the changes are Android / Google Play only, no version bump required.

## 13.16

### 13.16.1

#### (fix) `canPurchase` returns `false` for pending and unfinished transactions

`LocalReceipts.canPurchase` previously returned `true` whenever a matching transaction existed for a product but was neither consumed nor expired — letting the app start a second purchase while a previous one was still in flight ([#1705](https://github.com/j3k0/cordova-plugin-purchase/pull/1705)).

Two related corrections:

- **Deferred Google Play payments now block repurchase.** A transaction in the `PENDING` state (e.g. waiting for cash/family approval) reports `canPurchase = false` until the platform clears it.
- **Unfinished non-expiring transactions block repurchase.** The default for a matching, non-expiring transaction flipped from `true` to `false`, so an unconsumed entitlement blocks `order()` until `finish()` is called.

**Behavioral change to be aware of:** integrations that relied on `canPurchase` always being `true` for a product after purchase (and used another signal to gate the UI) will see `canPurchase` flip to `false` once a transaction exists for that product. Make sure consumables call `transaction.finish()` after granting the item — that returns `canPurchase` to `true`.

#### (build) Capacitor `dist/index.js` rebuilt by `make capacitor-package`

`make capacitor-package` now runs `cd capacitor && npm run build` so `capacitor/dist/index.js` — the file Capacitor apps actually load — stays in sync with `www/store.js`. Previously the Rollup bundle could silently go stale and ship outdated plugin code in the npm package. The harmless `THIS_IS_UNDEFINED` Rollup warning on the inlined `store.js` virtual module is now silenced.

### 13.16.0

#### Configurable `applicationUsername` obfuscation via `store.obfuscator`

The plugin now exposes `store.obfuscator` to control how `applicationUsername` is transformed before being passed to the native store. Pick `'uuid'` for new integrations — the value is hashed to a deterministic UUIDv3, which is a valid input for both Apple's `appAccountToken` (StoreKit 2) and Google Play's `obfuscatedAccountId` ([#1660](https://github.com/j3k0/cordova-plugin-purchase/issues/1660)).

```ts
store.applicationUsername = 'user-42';
store.obfuscator = 'uuid'; // recommended for new integrations
```

Available modes:

| Mode | Google Play | Apple SK1 (deprecated) | Apple SK2 |
|---|---|---|---|
| `'uuid'` (recommended) | UUIDv3 | UUIDv3 | UUIDv3 |
| `'legacy'` (default) | MD5 hash (32 hex) | raw value | UUIDv3 |
| `'disabled'` | raw value | raw value | raw value (must be a UUID) |
| `(username, platform) => string` | custom | custom → must be a UUID | custom → must be a UUID |

The default stays at `'legacy'` so existing integrations that already correlate the 32-hex MD5 value server-side keep working without changes.

#### (ios) Fix `appAccountToken` being randomized on StoreKit 2

When `applicationUsername` was not already a UUID string, the Capacitor StoreKit 2 bridge was falling back to a freshly generated `UUID()` — meaning every purchase carried a random `appAccountToken` instead of a value tied to the user ([#1665](https://github.com/j3k0/cordova-plugin-purchase/issues/1665)). The bridge now skips `appAccountToken` entirely when the value is not a valid UUID; with `store.obfuscator = 'uuid'`, the value is always a valid UUIDv3, so `appAccountToken` is reliably set and stable across purchases by the same user.

#### Deprecation: `additionalData.applicationUsername`

Passing `applicationUsername` per-transaction via `order(..., { applicationUsername })` is now **deprecated and ignored**. Set `store.applicationUsername` (or a `() => string` getter) once instead — this guarantees the value used at the native call site matches the value sent to the validator. Calls that still pass `additionalData.applicationUsername` emit a one-shot warning.

#### (changed) Own validation server: successful answers must include `data.id` and `data.transaction`

_Added after the release: this change wasn't in the original notes._

This only matters if you run your own receipt validation server (not iaptic). A successful answer (`ok: true`) is rejected as `BAD_RESPONSE` unless `data.id` is a string and `data.transaction` an object, as described in `Validator.Response.SuccessPayload`. Until 13.15.x, any answer with a boolean `ok` was accepted. If your server doesn't send these fields, purchases are never verified. The `transaction` requirement was dropped again in 13.20.1; `id` is still required.

#### Companion plugin compatibility

- **StoreKit 2 Plugin** (`cordova-plugin-purchase-storekit2`) — no version bump required. Its `purchase` bridge already validates `applicationUsername` as a UUID and skips `appAccountToken` when it isn't, matching the new Capacitor behavior.
- **Braintree Plugin**, **Apple Pay Plugin** — unaffected; no obfuscation is applied on those platforms.

## 13.15

### 13.15.4

#### (ios) Honor StoreKit 2 `isEligibleForIntroOffer` for intro price eligibility

Under StoreKit 2, the app store receipt is always empty — so the adapter's eligibility
path was short-circuiting and reporting every user as eligible for the introductory
price, even after they had already redeemed the free trial ([#1694](https://github.com/j3k0/cordova-plugin-purchase/issues/1694)). The native iOS plugin
(Capacitor and the StoreKit 2 Plugin) now surfaces `Product.SubscriptionInfo.isEligibleForIntroOffer`
on each loaded product, and the adapter seeds that authoritative answer into the
eligibility response. When the native answer is available, the receipt-based
`appStoreDiscountEligibilityDeterminer` is skipped entirely; when only some answers
are available (e.g. promotional offers), the native answer overlays the determiner's
response (native wins).

Requires the **StoreKit 2 Plugin** v1.0.5+ on Cordova, or the updated Capacitor plugin
bundled in this release. Older native builds that don't surface `introPriceEligible`
continue to work unchanged — eligibility falls back to the existing determiner path.

#### (capacitor) Export `package.json` for Capacitor CLI plugin discovery

`capacitor-plugin-cdv-purchase` now exports `./package.json` so `npx cap sync` can resolve the plugin manifest under modern package-exports resolution. Without this entry, Capacitor 7+ projects could fail to discover the plugin during sync. Contributed by @kstruempf in [#1696](https://github.com/j3k0/cordova-plugin-purchase/pull/1696).

### 13.15.3

#### (android) Harden purchase serialization against null AccountIdentifiers

Google's Play Billing Library declares `Purchase.getAccountIdentifiers()` as `@Nullable`, but the Cordova Android bridge was dereferencing it unconditionally in `toJSON()`. When Play Store returns `null` for a purchase made without `setObfuscatedAccountId()`, this throws an NPE that silently breaks the purchase-to-JS pipeline — matching the "Product Owned never fires" symptom reported in [#1690](https://github.com/j3k0/cordova-plugin-purchase/issues/1690). The Cordova plugin now matches the Capacitor plugin's existing null-guard.

Additional Android hardening shipped alongside:

- **Wider exception handling in `onPurchasesUpdated`** (Cordova and Capacitor). The catch block now handles `Exception` instead of only `JSONException`, so any unexpected serialization failure during a live purchase is surfaced through the normal error path instead of crashing the purchase listener.
- **(capacitor) `enableAutoServiceReconnection()` on the BillingClient.** The Capacitor Android plugin now enables PBL 8's automatic reconnection when Google Play Services disconnects (parity with the Cordova plugin).
- **(cordova) Deduplicate `mPurchases` in `onQueryPurchasesFinished`.** The internal purchase list is now cleared before re-populating, so repeated `store.restorePurchases()` or `queryPurchases()` calls don't accumulate stale duplicates.

#### (ios) Prevent sandbox dialog loop and stale ownership at app start

Contributed by @giacomoballi in [#1689](https://github.com/j3k0/cordova-plugin-purchase/pull/1689):

- **Sandbox dialog loop when the app receipt fails to load.** `upsertTransaction` now falls back to a synthetic `SKApplicationReceipt` so the promise resolves and the native transaction gets finished instead of looping the sandbox sign-in dialog indefinitely ([#1568](https://github.com/j3k0/cordova-plugin-purchase/issues/1568)).
- **Stale ownership at startup.** `loadReceipts()` now awaits `bridge.pendingTransactionsReady` (plus one task yield so async `upsertTransaction` chains can settle) instead of relying on a fixed 300 ms timeout. Transactions drained from the native queue are now guaranteed to be present in the returned receipt ([#1529](https://github.com/j3k0/cordova-plugin-purchase/issues/1529), [#1363](https://github.com/j3k0/cordova-plugin-purchase/issues/1363)).
- `initializeAppReceipt` now clears `_appStoreReceiptLoading` on the success path so subsequent loads are not blocked.

### 13.15.2

#### (capacitor) Capacitor 7 and 8 compatibility

`capacitor-plugin-cdv-purchase` now installs cleanly on Capacitor 7 and 8 projects. The `@capacitor/core` peer dependency has been widened from `^6.0.0` to `^6.0.0 || ^7.0.0 || ^8.0.0`, and the SPM manifest (`Package.swift`) plus the root podspec (`CapacitorPluginCdvPurchase.podspec`) are now included in the published npm tarball — previously they were omitted, so Capacitor 8 (SPM) and Capacitor 6/7 (CocoaPods) both failed during `npx cap sync ios`. See [#1692](https://github.com/j3k0/cordova-plugin-purchase/issues/1692).

#### (ios) StoreKit 2 reliability fixes

- **Stand down SK1 when StoreKit2Plugin is installed.** When both `cordova-plugin-purchase` and `cordova-plugin-purchase-storekit2` are installed on iOS 15+, SK1 no longer registers an `SKPaymentQueue` observer at launch. This eliminates duplicate transaction delivery and conflicting auto-finish behavior between SK1 and SK2's `Transaction.updates` stream. Requires `cordova-plugin-purchase-storekit2` for detection.
- **Surface existing subscriptions on Capacitor app relaunch.** The Capacitor SK2 plugin now emits current entitlements as `PaymentTransactionStateRestored` on `init()` so existing subscriptions are visible immediately — no manual restore required. Transaction deduplication via `processedTransactionIds` prevents double-emission from `Transaction.updates`.
- **Prevent `finish()` cascade on verified receipts.** The adapter's `finish()` now skips `receiptsUpdated` when the transaction is already FINISHED, avoiding cascading receipt update cycles when `finish(VerifiedReceipt)` is called multiple times. Native `finish()` is still called so the StoreKit queue stays clean.
- **Clear expired SK2 transactions before purchase.** Stale unfinished transactions were blocking SK2 from initiating a new purchase flow. The Capacitor iOS plugin now clears expired unfinished transactions before `product.purchase()`, matching the Cordova SK2 plugin behavior.
- **Restore FINISHED callback for subscriptions.** Removed a 60-second cooldown on the FINISHED state that was suppressing `finished()` callbacks and leaving the store in an inconsistent state (blocking new purchases). The subscription duplicate-transaction check is kept.
- **Auto-finish SK2 subscription duplicate transactions at the native level.** When SK2 delivers the same subscription purchase via both `product.purchase()` and `Transaction.updates` (different `transactionId`, same `originalTransactionId` + `purchaseDate`), the duplicate is now finished at the native level. Apple requires `Transaction.finish()` on every transaction — unfinished duplicates were being re-delivered by `Transaction.updates` on every app launch indefinitely.
- **Deduplicate SK2 subscription transactions in the adapter listener.** Only one of the duplicate events triggers `approved()` and a validation request. Previously both fired, causing two validation calls per purchase.
- **(ios) `getOffer()` now returns the default offer when discount offers exist.** Previously the method returned the first discount instead of the default offer. Discounts remain accessible by id.

#### (perf) Smaller validation requests

The `products` array (full catalog with offers and pricing phases) is now sent with receipt validation requests at most once per 24 hours instead of on every call, significantly reducing request payload size.

#### StoreKit 2 Plugin

- **cordova-plugin-purchase-storekit2 v1.0.4** — unify native log tag to `CdvPurchase.AppleAppStore.swift` so SK2 output is easier to filter in device logs alongside the rest of the Apple adapter.

### 13.15.1

- **(fix)** `store.getStorefront()` now works on Mac Catalyst (including Capacitor's "Designed for iPad" mode, which runs as a Catalyst AppKit process). The Capacitor plugin falls back to SK2's `Storefront.current` when SK1's `SKPaymentQueue.storefront` is nil, and the SK2 bridge routes through the `StoreKit2Plugin` (requires `cordova-plugin-purchase-storekit2` v1.0.3). See [#1691](https://github.com/j3k0/cordova-plugin-purchase/issues/1691)

#### StoreKit 2 Plugin

- **cordova-plugin-purchase-storekit2 v1.0.3** — add native `getStorefront` using `Storefront.current` (StoreKit 2). Previously the SK2 bridge routed `getStorefront` through the SK1 ObjC plugin, whose `SKPaymentQueue.storefront` returns nil on Mac Catalyst — causing `store.getStorefront()` to reject with "Storefront not available".

### 13.15.0

#### Native Capacitor plugin

The plugin now ships a native Capacitor adapter alongside the Cordova one. Capacitor apps can install `capacitor-plugin-cdv-purchase` directly instead of going through the Cordova compatibility layer. Full native bridges are provided for iOS (StoreKit 1 + StoreKit 2) and Android (Google Play Billing).

**Installation (Capacitor):**

```sh
npm install capacitor-plugin-cdv-purchase
npx cap sync
```

See [capacitor/README.md](./capacitor/README.md) for setup and usage.

CI matrix now covers Capacitor 6, 7, and 8 for iOS, plus Capacitor for Android.

#### (ios) Multi-quantity consumable purchases

Multi-quantity purchases are now supported on iOS in addition to Android. Pass a `quantity` value (1–10, Apple's limit) when calling `store.order()`:

```javascript
const error = await store.order(offer, { quantity: 3 });
```

The field lives at the top level of `AdditionalData`, and platforms advertise support via a new `orderQuantity` capability:

```javascript
if (store.checkSupport(CdvPurchase.Platform.APPLE_APPSTORE, 'orderQuantity')) {
  // show the quantity picker
}
```

See [doc/multi-quantity-purchases.md](./doc/multi-quantity-purchases.md) for details, including the client-side extraction pattern from `VerifiedPurchase` (which gained an optional `quantity` field too).

#### Storefront / country code API

A new `store.getStorefront()` (synchronous accessor) returns the user's billing country — useful for pricing, regional product filtering, or legal prompts. A `storefrontUpdated` event fires when the value changes (cached, fires only on actual change). Values refresh automatically after order, restore, and update flows.

```javascript
const storefront = store.getStorefront();
// { countryCode: 'US' }

store.when().storefrontUpdated(s => { /* ... */ });
```

Supported platforms advertise it via the new `getStorefront` capability. Available on the Apple AppStore adapter (SK1 + SK2), Google Play, and through the native Capacitor plugin.

#### (googleplay) Fix price macros returning zeros for multi-offer in-app products

When a one-time product had multiple offers (v12.0 format), price and currency macros returned zeros because the wrong offer was picked for macro resolution. Now the first available offer with pricing data is used.

#### StoreKit 2 Plugin

- **cordova-plugin-purchase-storekit2 v1.0.1** — load `Transaction.currentEntitlements` at startup so existing subscriptions are visible immediately, instead of requiring a manual restore or a renewal event to surface them.

## 13.14

### 13.14.0

#### (ios) StoreKit 2 support via extension plugin

StoreKit 2 is now supported as an optional extension. When `cordova-plugin-purchase-storekit2` is installed, the Apple AppStore adapter automatically upgrades from StoreKit 1 to StoreKit 2 on iOS 15+ devices — no code changes needed.

**Installation:**

```sh
cordova plugin add cordova-plugin-purchase-storekit2
```

**Requirements:** cordova-ios 7+ (tested with cordova-ios 8).

**What changes with StoreKit 2:**

- Per-transaction JWS (JSON Web Signature) tokens replace the monolithic `appStoreReceipt`
- Receipt validation uses transaction type `apple-sk2` with `jwsRepresentation` field
- Native async/await APIs for product loading, purchases, and transaction observation
- Built-in support for manage subscriptions, offer code redemption sheets

**Architecture:**

- Main plugin gains a shared `BridgeInterface`, an SK2 TypeScript bridge, and adapter changes for runtime SK2 detection
- Extension plugin (`cordova-plugin-purchase-storekit2`) contains only the Swift native code and a JS marker file
- Falls back to StoreKit 1 when the extension is not installed or on iOS < 15

#### StoreKit 2 Plugin

- **cordova-plugin-purchase-storekit2 v1.0.0** — initial release. Ships the native StoreKit 2 Swift bridge used by the main plugin when the extension is present on iOS 15+.

## 13.13

### 13.13.1

#### (ios) Remove unused FileUtility class — fixes #1657

FileUtility was unused and missing `#import <Foundation/Foundation.h>`, causing build failures with cordova-ios 8 and Capacitor on Xcode 16.

### 13.13.0

#### (googleplay) Upgrade to Google Play Billing Library 8.3.0

Major upgrade from 7.1.1 to 8.3.0. Key changes:

**Breaking Changes (internal):**
- Updated `enablePendingPurchases()` API to use `PendingPurchasesParams`
- Requires `minSdkVersion` 23 or higher (Billing Library 8.1.0+ requirement)

**New Features:**
- Auto service reconnection for more reliable billing client connections
- One-time product offers - INAPP products can now have multiple offers (v12.0 format)
- Enabled pending purchases for one-time products and prepaid plans
- Suspended subscriptions now returned in purchases list (aligns with Apple behavior)

**New Bridge Types:**
- `InAppOffer` interface for one-time product offers
- `offers?: InAppOffer[]` on InAppProduct for v12.0 format products

**Note on Suspended Subscriptions:**

Previously, Google Play didn't return suspended subscriptions (paused or payment on hold) in the purchases list. Now it does, aligning with Apple's behavior. Suspended subscriptions have an `expirationDate` in the past, so `product.owned` will correctly return `false`. No code changes are needed - the existing `expirationDate` check handles this automatically.

See Google Play Billing release notes for full details:
https://developer.android.com/google/play/billing/release-notes

## 13.12

### 13.12.1

#### (googleplay) Fix #1434 - validProducts.find is not a product

Some users had this occasional error:

    Error: TypeError: validProducts.find is not a function
        at http://localhost/:9909:64
        at Array.map (<anonymous>)
        at iabLoaded (http://localhost/:9908:46)
        at Object.callbackFromNative (http://localhost/:1708:52)
        at <anonymous>:1:9

This happened when another call to the native side was made before the list of products was returned (race condition kind of bug). It's fixed in that release.

### 13.12.0

#### (googleplay) Upgrade to Google Play Billing library 7.1.1

- Improved thread safety related to connection status and management.
- Added new testing response codes to BillingResult

https://developer.android.com/google/play/billing/release-notes

#### (all) Fix issue with large number of transactions

In particular, when calling "restorePurchases" in Apple and the user has more than 100 transactions.

- 5e2ad5b Delay processing of updated receipts
- 71a071c Do not retrigger "approved" for a given transaction until a minute has elapsed

#### (appstore) Fix issue with event handling when autoFinish is set

Issue #1526, approved never fires after initiating the purchase when autoFinish was set.

#### (all) Fix receipt without a transaction

Issue #1526

#### Minor changes

Logs and documentation

## 13.11

### 13.11.1

#### Fix running from browser with Capacitor

Add `Utils.platformId()` helper function to get rid of an error when running a Capacitor app in a browser.

Ref issue #1566

### 13.11.0

#### Upgrade to Google Play Billing library 7.0.0

It's a backward compatible update, main visible change is the ProrationMode being renamed ReplacementMode (but the plugin kept the old enum and fields for compatibility).

## 13.10

### 13.10.4

#### Fix build issue on android

Java compiler started complaining about an implicit parameter. This patch fixes it.

Ref issue #1564

### 13.10.3

#### Fix issue when a callback is null or undefined

Ref issue #1557

### 13.10.2

#### Add `validationDate` to verified receipts

`validationDate` can be set server side (the validation request response), to provide a more reliable clock time than the device's when needed.

### 13.10.1

#### Fix store.initialize() when passed a single value

`store.initialize()` was supposed to work when passed a single value instead of an array. It turns out there was a regression, fixed with this release.

#### Add store.when().initiated(transaction)

Allows monitoring `INITIATED` (new) transactions.

```ts
store.when().initiated(transaction => {
  // a new transaction has been initiated.
});
```

### 13.10.0

#### (googleplay) Add "isConsumed" to consumed transactions

Local Google Play transaction now contain `isConsumed`, which is the same as `isAcknowledged`, but only set for consumable products.

#### Make it easier to debug callback calls

It's now possible to add a name to callbacks registered with "store.when()"

When callbacks are triggered, the reason is logged to the console.

#### Prevent instanciating CdvPurchase.store twice

So when ionic packages the plugin with the app code, no double instantiations of the plugin is performed.

## 13.9.0

#### (appstore) store.restorePurchases() return potential errors

The return value for `store.restorePurchases()` has been changed from `Promise<void>` to `Promise<IError|undefined>`.

You can now inspect the value returned to figure out if processing complete with or without errors.

#### (appstore) Fix forceReceiptReload

In certain conditions (calls to `order` and `restorePurchases`), the AppStore adapter wants to force a refresh of the application receipt. This fix prevents it from returning the version cached in memory.

## 13.8

### 13.8.6

#### Add CdvPurchase.Utils.platformName()

Convert `CdvPurchase.Platform` enum values to a more user friendly version.

Usage:

```ts
console.log(CdvPurchase.Utils.platformName(myTransaction.platform));

// returns "App Store" or "Google Play" or "Braintree", ....
```

#### Increase expiry monitor's grace period on Google Play

The 10 seconds wait before refreshing an expired subscription on Google Play wasn't enough: increased to 30 seconds.

Ref #1468

### 13.8.5

Fixes for Apple AppStore's introductory periods and
subscription renewals.

#### Load products and receipts in parallel on Apple

This solves the issue with processing the eligibility of
introductory periods.

#### Increase grace period for Apple subscription before refresh

After observing that Apple sometime needs more than a
minute before the API returns the subscription renewal
transaction, we increased the local grace period (time
before refresh) to 90 seconds.

```ts
CdvPurchase.Internal.ExpiryMonitor.GRACE_PERIOD_MS[Platform.APPLE_APPSTORE] = 90000;
```

### 13.8.4

#### Trim product titles on Google Play

Google Play returns the app name in parenthesis in product titles. The plugin
now automatically trims it from the app name.

This behavior can be disabled by setting:

```ts
CdvPurchase.GooglePlay.Adapter.trimProductTitles = false
```

#### Automatically re-validate just-expired subscriptions

The plugin will now monitor active subscripion purchases (as returned by a
receipt validation service) and re-validate the receipt automatically when the
subscription expires or renews.

You can customize the expiry monitor (which should rarely be needed):

```ts
// interval between checks in milliseconds
CdvPurchase.Internal.ExpiryMonitor.INTERVAL_MS = 10000; // default: 10s

// extra time before a subscription is considered expired (when re-validating
// too early, sometime the new transaction isn't available yet).
CdvPurchase.Internal.ExpiryMonitor.GRACE_PERIOD_MS = 10000; // default: 10s
```

#### Add expiry date to Test Adapter's subscription

The expiry date was missing from the test product:

```ts
CdvPurchase.Test.testProducts.PAID_SUBSCRIPTION
```

### 13.8.3

Fix npm package.

### 13.8.2

#### store.applicationUsername can return `undefined`

If no user is logged in, you `applicationUsername` function can return
undefined.

#### Add "productId" and "platform" to Error objects

All errors now include the "platform" and "productId" field (when applicable),
to get more context.

### 13.8.1

#### Fix AppStore eligibility determination of intro period

In the case where the StoreKit SDK doesn't return a "discounts" array,
determining the eligility of the intro period using iaptic was not functional.

### 13.8.0

#### Upgrade to Google Play Billing library 5.2.1

Adds access to offer and base plan identifiers.

#### Handle validator answer with code `VALIDATOR_SUBSCRIPTION_EXPIRED`

For backward compatibility, the validator also support responses with a 6778003
error code (expired) when the validated transaction is expired.

#### Fix: AppStore adapter should only return a localReceipt on iOS

A dummy appstore receipt was listed on other platforms, this is fixed.

#### Prevent various issues

**Prevent double calls to approved callbacks**

Make sure `.approved()` is only called once during a small time frame.

**Skip quick successive calls to store.update()**

The update will be performed only if `store.update()` or `store.initialize()`
was called less than `store.minTimeBetweenUpdates` milliseconds.

This make it safer to always call `store.update()` when entering the app's
Store screen.

**Block double callback registrations**

Throw an error when attempting the re-register an existing callback for a given
event handler. This is indicative of initialization code being run more than
once.

## 13.7.0

#### Fix AppStore introctory prices

Fix a regression with introctory prices on iOS. Unclear when this happened,
according to Apple documentation, the "discounts" array should contain the
introctory prices, but it turns out it does not anymore.

#### Set ES6 as minimal javascript version

Down from ES2015, for broader compatibility.

#### Ensure verify() resolves even if there's no validator

Some user do not specify a receipt validator but want to call
"transaction.verify()" (for example app building frameworks).

This changes makes sure the behavior gets back like it used to be in earlier
versions of the plugin.

## 13.6

### 13.6.0

#### Add store.when().receiptsReady(cb)

The "receiptsReady" event is triggered only once, as soon as all platforms are
done loading the receipts from the SDK.

It can be used by applications that do not rely on receipt validation, in order
to wait for the list of purchases reported by the native SDK to have been
processed. For example, before running some code that check products ownership
statuses at startup.

```ts
// at startup
CdvPurchase.store.when().receiptsReady(() => {
  console.log('All platforms have loaded their local receipts');
  console.log('Feature X: ' + CdvPurchase.store.get('unlock-feature-x').owned);
});
```

If the receipts have already been loaded before you setup this event handler,
it will be called immediately.

Users using a receipt validation server should rely on receiptsVerified()
instead (see below).

#### Add store.when().receiptsVerified(cb)

Similarly to "receiptsReady", "receiptsVerified" is triggered only once: after
all platforms have loaded their receipts and those have been verified by the
receipt validation server.

It can be used by applications that DO rely on receipt validation, in order to
wait for all receipts to have been processed by the receipt validation service.
A good use case is to encapsulate startup code that check products ownership
status.

```ts
// at startup
CdvPurchase.store.when().receiptsVerified(() => {
  console.log('Receipts have been validated');
  if (CdvPurchase.store.get('monthly').owned) {
    openMainScreen();
  }
  else {
    openSubscriptionScreen();
  }
});
```

If the receipts have already been verified before you setup this event handler,
it will be called immediately.

#### Add store.when().pending(cb)

This event handler can be notified when a transaction enters the "PENDING"
state, which happens when a user has "Ask to Buy" enabled, or in country where
cash payment is an option.

```ts
store.when().pending(transaction => {
  // Transaction is pending (waiting for parent approval, cash payment, ...)
});
```

#### Remove autogrouping of products

Starting at version 13.4.0, products were automatically added to the "default"
group. This created more issues than it solved, because it let the plugin
automatically try to replace potentially unrelated products.

People willing to rely on automatic subscription replacement on Android should
explicitely set those product's `group` property when registering them. Or
should use the `oldPurchaseToken` property when making an order.

**Examples:**

```ts
// Replace an old purchase when finalizing the new one on google play.
store.order(product, {
  googlePlay: {
    oldPurchaseToken: 'abcdefghijkl',
    prorationMode: CdvPurchase.GooglePlay.ProrationMode.IMMEDIATE_AND_CHARGE_PRORATED_PRICE,
  }
});

// For those 2 subscription products, the plugin will automatically replace
// the currently owned one (if any) when placing a new order.
store.register([{
  id: 'no_ads_yearly',
  type: ProductType.PAID_SUBSCRIPTION,
  platform: Platform.GOOGLE_PLAY,
  group: 'noAds'
}, {
  id: 'no_ads_monthly',
  type: ProductType.PAID_SUBSCRIPTION,
  platform: Platform.GOOGLE_PLAY,
  group: 'noAds'
}]);
```

## 13.5

### 13.5.0 - Add timeout to validation requests

By default, the plugin will now setup a 20 seconds timeout for receipt validation requests.

Receipt validation timeout can be detected using the following code:

```ts
CdvPurchase.store.when().unverified(function(response) {
  if (response.payload.code === CdvPurchase.ErrorCode.COMMUNICATION) {
    if (response.payload.status === CdvPurchase.Utils.Ajax.HTTP_REQUEST_TIMEOUT) {
      // request timeout
    }
  }
});
```

The value for timeout can be customized by specifying the validator this way:

```ts
CdvPurchase.store.validator = {
  url: 'https://validator.iaptic.com',
  timeout: 30000, // in milliseconds
}
```

## 13.4

### 13.4.3 - Add HTTP status to receipt validation error payload

Let the app know the HTTP status for a failed receipt validation call, in "response.payload.status".

```ts
CdvPurchase.store.when().unverified(response => {
    if (response.payload.code === CdvPurchase.ErrorCode.COMMUNICATION) {
        console.log("HTTP ERROR: " + response.payload.status);
    }
});
```

### 13.4.2 - Fix "owned" status when validator returns "isExpired"

Attempt to fix issue #1406 on iOS, with Ionic v6: `applicationUsername` isn't attached to purchase, it seems like this is due to strings passed as a subclass of NSString on this platform.

### 13.4.1 - Fix "owned" status when validator returns "isExpired"

Issue #1408 fixed. If the validator returns `isExpired`, the `owned()` method was returning an incorrect result.

### 13.4.0 - Product groups and Google Play

Products are now part of the `"default"` group when none is provided, as per the documentation. This is used on Google Play to automatically replace existing subscription by the newly ordered one.

This update can break your app if you have multiple **independent** subscription products on Google Play, as purchasing a subscription product will now cancel any existing one by default.

Use the `group` property in `store.register` to force legacy subscription products to be part of different groups.

## 13.3

Adding back functionalities that existed in version 11 of the plugin, mostly on iOS, and a few fixes. Detail below.

### 13.3.3 - Use canMakePayments on Apple AppStore

`offer.canPurchase` will be false if the platform reports that it doesn't support the "order" functionality.

When you check if the offer can be purchased, the plugin will now use the value from `canMakePurchases` (for Apple AppStore).

```ts
if (!offer.canPurchase) {
  // the given offer cannot be purchased. hide it or hide the buy button.
}
```

If none of the offers can be purchased, you can choose to hide the whole store.

There are 2 reasons why an offer cannot be purchased:

1. Product is already owned (see `product.owned`)
2. The adapter don't support "order()"

If you really want to access the low-level value of `canMakePurchases` you can do it like so:

```
const appStore = store.getAdapter(CdvPurchase.Platform.APPLE_APPSTORE);
if (appStore && appStore.checkSupport('order')) {
  // user can make payments
}
```

Ref #1378

### 13.3.2 - Add support for promotional offers on Apple AppStore

You can order a discount offer by providing additional data to "offer.order()" like so:

```ts
offer.order({
  appStore: {
    discount: {
      id: "discount-id",
      key: "...",
      nonce: "...",
      signature: "...",
      timestamp: "...",
    }
  }
});
```

Check Apple documentation about the meaning of those fields and how to fill them. https://developer.apple.com/documentation/storekit/in-app_purchase/original_api_for_in-app_purchase/subscriptions_and_offers/setting_up_promotional_offers?language=objc

You can check this old example server here: https://github.com/j3k0/nodejs-suboffer-signature-server

### 13.3.1 - Fix "store.order" promise resolution

Wait for the transaction to be purchased or the purchase cancelled before resolving.

Example usage:

```ts
store.order(offer)
  .then((result) => {
    if (result && result.isError) {
      if (result.code === CdvPurchase.ErrorCode.PAYMENT_CANCELLED) {
        // Payment cancelled: window closed by user
      }
      else {
        // Payment failed: check result.message
      }
    }
    else {
      // Success
    }
  });
```

### 13.3.0

#### Add the AppStore `autoFinish` option

Use this if the transaction queue is filled with unwanted transactions (in development).
It's safe to keep this option to "true" when using a receipt validation server and you only sell subscriptions

Example:

```ts
store.initialize([
  {
    platform: Platform.APPLE_APPSTORE,
    options: { autoFinish: true }
  },
  Platform.GOOGLE_PLAY
]);
```

#### Optimize AppStore receipt loaded multiple times in parallel

When the Apple `appStoreReceipt` is loaded from multiple source, it resulted in a lot of duplicate calls. 13.3.0 optimizes this use case.

#### Add transactionId and purchaseId to VerifiedPurchase

It's just a TypeScript definition since the plugin doesn't do much with it, but it has been requested by a few users.

## 13.2

### 13.2.1 - Fixing parsing of incorrectly formatted validator response

### 13.2.0

#### Adding store.when().unverified()

`unverified` will be called when receipt validation failed.

#### Fixing `Product.pricing`

Issue #1368 fixed: `product.pricing` was always `undefined`.

## 13.1

### 13.1.6 - Fixing `appStoreReceipt` null on first launch

Bug hasn't been reproduced, but the fix should handle the error case that happened to this user (based on the provided logs).

### 13.1.5 - AppStore fixes

- 51400ab Adding in-progress transaction to a pseudo receipt
- c0e47b3 Reloading receipt from native side before receipt validation
- 5a8542b Improved error reporting
- 7a80a6d Do not call "finished" for failed transactions
- 348431e Report success/failure of purchase
- e53017c Fix crash when logged out of iCloud (#1354)

### 13.1.4 - AppStore fixes

* b692e21 Don't error if finishing already finished transaction
* 49c0508 Force receipt refresh after order() and restorePurchases()

### 13.1.3

Fixing some receipt validation use cases on Apple devices.

* 9cfce2d Load missing iOS appStoreReceipt when validation call is requested
* 2569147 Update validator functions to include the receipts
* f03a751 Refresh appStoreReceipt if empty at validation stage

### Update to requestPayment()

In the payment request, the `items` array now replace the `productIds` array. Use this array to define the list of items the user is paying for. For example:

```ts
CdvPurchase.store.requestPayment({
  platform: CdvPurchase.Platform.BRAINTREE,
  amountMicros: 11000000,
  currency: 'USD',
  items: [{
    id: 'margherita_large',
    title: 'Pizza Margherita Large',
    pricing: {
      priceMicros: 10000000,
    }
  }, {
    id: 'delivery_standard',
    title: 'Delivery',
    pricing: {
      priceMicros: 1000000,
    }
  }]
});
```

The format for items makes them compatible with products loaded from the stores. You can then manage your inventory on Google Play but allow payment for those Google Play products using Braintree:

```ts
store.register([{
  id: 'five_tokens',
  type: ProductType.CONSUMABLE
  platform: Platform.GOOGLE_PLAY,
}]);

// Later on...
store.requestPayment({
  platform: CdvPurchase.Platform.BRAINTREE,
  amountMicros: 11000000,
  currency: 'USD',
  items: [store.get('five_tokens')],
});
```

See [PaymentRequest](https://github.com/j3k0/cordova-plugin-purchase/blob/master/api/interfaces/CdvPurchase.PaymentRequest.md) and [PaymentRequestItem](https://github.com/j3k0/cordova-plugin-purchase/blob/master/api/interfaces/CdvPurchase.PaymentRequestItem.md) for details.

### Fixes for Braintree.requestPayment()

Bug fixes:

* Properly using the provided `applePayOptions`
* Detecting payment request cancellations by user

### requestPayment() amount computed from items

If the amount is not provided in a payment request, it will be computed as the sum of all items.

Currency will also be retrieved from the items when missing.

## 13.0

This is a full rewrite of the API, updated to allow:

 * using multiple payment processors in parallel
 * exposing multiple offers for a single product and complex pricing
 * exposing purchases from receipts (either local receipts or verified from a server)
 * placing custom payment requests

All JavaScript code has being rewritten in TypeScript, typings are now 100% complete and accurate.

If you're upgrading from an earlier version, check the [migration guide](https://github.com/j3k0/cordova-plugin-purchase/wiki/HOWTO:-Migrate-to-v13).

The native code is built using version 12 as starting point, so all features from version 12 are available as well.

### Braintree

This version introduces support for Braintree as a payment processor, it requires an additional plugin to add the libraries to your project: https://github.com/j3k0/cordova-plugin-purchase-braintree

The Braintree integration supports payment with 3DSecure and Apple Pay.

### Windows Store

Support for payments on Windows Store has been dropped. It will be back in a later version.

### Overview

The new API separates the different concepts with their own first-level entities:

- Products
- Offers
- Receipts
- Transactions

**Products / Offers** will contain the definition of what's available to the user to purchase.

**Receipts / Transactions** will contain details about what the user has purchased.

In the new API, it is possible to initiate transactions not necessarily linked with a product (using payment processors like Braintree).

It defines a generic Adapter interface, implemented by the various payment platforms. The core of the plugin controls and monitors the different active adapters and expose the unified API. Previously, we basically had an iOS implementation of the unified API (using StoreKit), an android implementation, etc... Now, many adapters can coexist in peace.

## 12.0.0

This was a first attempt to port the code to billing library v5. It's not recommended to use this version as, trying to keep the API backward compatible, made it messy and bug prone. Use version 13.

### Upgrade to Google Play Billing library v5.0

With the upgrade to Google Play Billing library v5.0, many things will changes related to subscriptions, most importantly with the introduction of "subscription offers" and "pricing phases".

**Receipt validations**

Note that, at the time of writing this, validating purchases made with the Google Play Billing library v5.0 required the use the the SubscriptionV2 API. This API is already supported by [iaptic](https://www.iaptic.com/), the successor to Fovea's receipt validation service, so it might be a good option if you do not want to implement this new API.

### (Google Play) `store.launchPriceChangeConfirmationFlow` - Update

With Google Play, `store.launchPriceChangeConfirmationFlow(productId, callback)` is now the same as calling `store.manageSubscription()`. The underlying method provided by Google has been removed: https://developer.android.com/reference/com/android/billingclient/api/PriceChangeFlowParams - A deep link to the subscription management page on Google Play is now the newly recommended method.

### NEW: `product.offers` - Subscription Offers support

A single subscription product can now be purchased with different offers. See https://developer.android.com/google/play/billing/subscriptions

To enable this new feature in a backward compatible way, the plugin will generate one product for each offer.

The generated products will have all the attributes of a legacy subscription product, with those noticeable values:

 * `id`: `PARENT_PRODUCT_ID@OFFER_TOKEN`.
 * `group`: `PARENT_PRODUCT_ID`.

The parent product will have an `offers` attributes. It's an array of strings containing the identifiers for all offers available to the user.

You can get the information for those offers with `store.get(offerId)`, they are represented as virtual products.

### NEW: `product.pricingPhases` - Flexible Pricing Phases support

Google now allows more flexible pricing in multiple phases. While it's currently limited to 2 phases, the API doesn't really impose that limitation.

To reflect this, the plugin now include prices in the `product.pricingPhases` attribute. It's an array of phases, with various costs, durations and recurrence modes. When present, this supersedes the legacy way of including prices and durations.

Here is the newly defined type:

```typescript
/** Description of a phase for the pricing of a purchase. */
export interface IPricingPhase {
   /** Price formatted for humans */
   price: string;
   /** Price in micro-units (divide by 1000000 to get numeric price) */
   priceMicros: number;
   /** Currency code */
   currency?: string;
   /** ISO 8601 duration of the period (https://en.wikipedia.org/wiki/ISO_8601#Durations) */
   billingPeriod?: string;
   /** Number of recurrence cycles (if recurrenceMode is FINITE_RECURRING) */
   billingCycles?: number;
   /** Type of recurring payment */
   recurrenceMode?: RecurrenceMode;
   /** Payment mode for the pricing phase ("PayAsYouGo", "UpFront", or "FreeTrial") */
   paymentMode?: IPaymentMode;
}

/**
 * Type of recurring payment
 *
 * - FINITE_RECURRING: Payment recurs for a fixed number of billing period set in `paymentPhase.cycles`.
 * - INFINITE_RECURRING: Payment recurs for infinite billing periods unless cancelled.
 * - NON_RECURRING: A one time charge that does not repeat.
 */
export type RecurrenceMode = "NON_RECURRING" | "FINITE_RECURRING" | "INFINITE_RECURRING";
```

You can also keep the plugin in `v11` compatibility mode using `store.compatibility = 11` (or lower), in which case the legacy "introPrice", "billingPeriod" and such will be filled using the content of the pricingPhases array. Notice that this legacy mode can only support **at most** 2 pricing phases.

When in `v11` compatibility mode:

 - prices and billing periods will be set using values from the last of the pricing phases.
 - intro prices and billing periods will be set with the values from the first pricing phase (if there are more than one)
 - product prices and billing periods will be set using values from the first offer for that product.

### NEW: `store.compatibility` - Legacy compatibility

Let the plugin operate in compatibility mode by filling in deprecated fields. By default, the plugin does not attempt to work in compatibility mode.

* Anything lower than `12` will use the legacy product price definition instead of the more generic `offers` property.
* Anything lower than `10` will use the old names for intro period period definitions.

**NOTE**: the plugin might not be able to describe all Google Play subscription plans in compatibility mode (when non backward-compatible pricing modes are being used, for instance if there are more than 2 pricing phases).

## 11.0.0

### Upgrade to Google Play Billing library v4.0

With the upgrade to the Billing Library v4, the main change was the way subscriptions are upgraded / downgraded. However, as this plugin offers a more high level interface, we were able to implement this migration in a non breaking way.

There are 2 noticeable additions to the API:

####  `store.launchPriceChangeConfirmationFlow(productId, callback)`

Android only: display a generic dialog notifying the user of a subscription price change.

See https://developer.android.com/google/play/billing/subscriptions#price-change-communicate

* This call does nothing on iOS and Microsoft UWP.

##### example usage

```js
   store.launchPriceChangeConfirmationFlow('my_product_id', function(status) {
     if (status === "OK") { /* approved */ }
     if (status === "UserCanceled") { /* dialog canceled by user */ }
     if (status === "UnknownProduct") { /* trying to update price of an unregistered product */ }
   }));
```

#### `"IMMEDIATE_AND_CHARGE_FULL_PRICE"` proration mode

The proration mode is passed to `store.order()`, in the `additionalData.prorationMode` field.

If `IMMEDIATE_AND_CHARGE_FULL_PRICE` proration mode is used when upgrading / downgrading a subscription, the replacement takes effect immediately, and the user is charged full price of new plan and is given a full billing cycle of subscription, plus remaining prorated time from the old plan.

## 10.6.1

Bug fixes:

 * c5fdc88 (android) Fix #1223 - Product with no title
 * 0f828c6 (android) Fix issue in order() when `additionalData` is undefined

## 10.6.0

### Use the advanced-http plugin when installed

Receipt validation requests will use the [advanced-http plugin](https://github.com/silkimen/cordova-plugin-advanced-http) when it is installed.

This allows to setup some extra options (like header authentication) and get rid of CORS issues.

See 68a6c3f

### Bug fixes

 * 29af7bd (ios) Fix #1190 crash when order invalid product
 * 98f7323 (android) Fix #1201: Parsing of free trial periods

## 10.5.4

#### Add support for custom headers to validator call

`store.validatorCustomHeaders` can be set to an object containing keys and values of headers to be sent to the receipt validation server.

See 256a10e baae021

#### Minor changes

 * fb249b6 Adjust validator retry delay
    * When the request to the receipt validator fails, we now increase the retry delay to less agressive values.
 * 91489a4 (android) Query purchase on start every 24h only
    * The plugin used to query for purchases each time the app was sent to foreground.
    * No need to query more often than every 24h, to frequent calls used to causes issues (especially overlapping calls).
    * Ref #1110

#### Chores

 * 7be2fe6 Upgrade Google Billing Library to v3.0.3
 * eda72d7 (typescript) Integrate the documentation
 * f8bd21d (typescript) Add typings for refresh() return value

#### Bug fixes

 * ad70db7 (android) Fix #1126 - DEFERRED prorationMode typo

## 10.5.2

 * 7e9d58b (ios) Fix #1142 - Wrong references to `storekit.ERR_*`

## 10.5.1

 * c98817e Fix type chek error on tsc `^4.0.5`
   * Contributed by @caiiiycuk
 * 08e271d Minor improvement to `store.order()`

## 10.5.0

**XCode 12** (with support for iOS 14.0 new APIs) **is required to use this version of the plugin for iOS**.

#### dd6bf6f Add `store.redeem()`

Redeems a promotional offer from within the app.

   * On iOS, calling `store.redeem()` will open the Code Redemption Sheet.
       * See the [offer codes documentation](https://developer.apple.com/app-store/subscriptions/#offer-codes) for details.
   * This call does nothing on Android and Microsoft UWP.

**example usage**

```js
    store.redeem();
```

## 10.4.0

This release contains fixes for minor bugs and edge cases.

#### c579e87 Improve use of `isExpired` collection field

The plugin now better handles the case where the receipt validator reports a subscription as expired using the `collection` field, even when this happens when validating the application receipt.

In particular, with this change, the `expired` event will be triggered when subscription expiry is set this way.

#### c0fc12e (ios) Limit interactive renewals detection to 1 hour

This fixes an issue where, for some users, the receipt was ever-refreshing because the plugin though it just expired, while this happened long ago.

#### 43eff81 (ios) Don't assume in_app array is sorted

`in_app` used to be sorted chronologically, it's not true anymore. It was a bad assumption anyway.

#### fba6605 (ios) Fix #1123 - Found nil parameter when creating SKPaymentDiscount

`SKPaymentDiscount` was mistakenly initiated with `nil` parameters, which iOS 14.1 started to complain about.

#### Chores

 * 9193479 Add `store.applicationUsername` to typescript definitions
 * c1612e6 (ios) Remove "const" from ios-adapter.js
   * Keep the plugin compatible with old javascript engines.

## 10.3.0

### (android) Upgrade to Google Play Billing Library to 3.0.0

The upgrade to the latest version of Google Play Billing Library comes with some difference, mainly in the native code, but also some new features and modified options.

#### Subscription proration modes

When upgrading and downgrading a subscription, you can now specify the proration mode, i.e. when and how the replacement will take place.

To support this, the plugin now accepts the `prorationMode` key in the `additionalData` passed to the `store.order()` function. Itis a string that describes the proration mode to apply when upgrading/downgrading a subscription with `oldSku` on Android. See https://developer.android.com/google/play/billing/subs#change

**Possible values:**
 - `DEFERRED` - Replacement takes effect when the old plan expires, and the new price will be charged at the same time.
 - `IMMEDIATE_AND_CHARGE_PRORATED_PRICE` - Replacement takes effect immediately, and the billing cycle remains the same.
 - `IMMEDIATE_WITHOUT_PRORATION` - Replacement takes effect immediately, and the new price will be charged on next recurrence time.
 - `IMMEDIATE_WITH_TIME_PRORATION` - Replacement takes effect immediately, and the remaining time will be prorated and credited to the user.

#### Removing developerPayload

`developerPayload` isn't supported anymore with Billing Library v3. See https://developer.android.com/google/play/billing/developer-payload

#### Update the subscription upgrade / downgrade

The new version now requires the `oldPurchaseToken` next to the `oldSku` to upgrade a subscription. This is a random string that identifies a purchase. The plugin is smart enough to figure it out for you when upgrading a subscription so there shouldn't be a reason to update your code.

However, it's now possible to force the value for this parameter (in case you have a doubt whether the running instance of your app doesn't have the latest data, this might safeguard against a unwanted upgrade).

### (all) Add `.failed` and `.cancelled` to `refresh()` return value

Allows apps to display some UI element while the `refresh()` operation is in progress.

### Disable retrying validator for expired subscription

This code dates from the era before Apple was returning the `latest_receipt_info` in the validator. There is no need to refresh the receipt anymore to make sure we have the latest info.

### Bugs

- (ios) Fix #1066 bug readonly property with WKWebView
- (ios) #1092 Disable appStoreReceipt refresh on purchase
   - Calling refreshReceipt on iOS was triggering an unecessary password prompt, different from the fingerprint validation required by a purchase.

## 10.2.0

### (all) Add `product.device` to validation requests

This will extend the info already retrieved from cordova-plugin-device. See f636bcf

### (android) Upgrade play billing library to 2.2.0

See  f0da787

### (all) Set `ineligibleForIntroPrice` to all group members

When a product is ineligible for introductory price, all members of the subscriptions group should be ineligible as well. See fc1b39e

## 10.1.2

### Add promise-like return value to store.refresh

`store.refresh()` now returns a promise-like object with the following functions:
- `.completed(fn)` - Calls `fn` when the queue of previous purchases have been processed. At this point, all previously owned products should be in the approved state.
- `.finished(fn)` - Calls `fn` when all purchased in the approved state have been finished or expired.

In the case of the restore purchases call, you will want to hide any progress bar when the `finished` callback is called.

```html
<button onclick="restorePurchases()">Restore Purchases</button>
```

```js
function restorePurchases() {
   showProgress();
   store.refresh().finished(hideProgress);
}
```

## 10.1.1

* (ios) Refresh `appStoreReceipt` when purchase starts
* (ios) Add `appStoreReceipt` to `approved` products
* Fix `store.register()` when given an empty array

## 10.1.0

### (ios) Add support for deferred purchases

Add `deferred` status information to products in the `INITIATED `state.
- `product.deferred` - Purchase has been initiated but is waiting for external action (for example, Ask to Buy on iOS).

see https://developer.apple.com/documentation/storekit/skpaymenttransactionstate/skpaymenttransactionstatedeferred

### (ios) Show restore receipt error reason

Add the native error code from restorePurchases to the error message.

### (android) Implement store.update()

Refresh the status of purchase (pretty much same as `store.refresh()`)

### (all) Send device information with validation requests.

Add information to receipt validation requests that can serve different functions:

- handling support requests
- fraud detection
- analytics
- tracking

Information sent to the validator can be customized with `store.validator_privacy_policy`
- `store.validator_privacy_policy` is an array of allowed functions.
    - `fraud` - send data required for fraud detection.
        - A hashed fingerprint of the device identifier or model. It allows to trigger alerts on your server when a lot of devices share a single receipt.
    - `support` - send information required for handling support request (OS, OS version, Device Manufacturer, Cordova version, ...)
    - `analytics` - same data as `support`, but indicate you'll make a different use of the data.
    - `tracking` - send device identifiers and/or uuid (if available).

Default: `store.validator_privacy_policy = ['fraud', 'support', 'analytics']`

**Important**: this feature requires device information. On Cordova, install the `cordova-plugin-device` plugin. On Capacitor, `@capacitor/device` is detected automatically via the plugin proxy — no extra install needed.

See 58e24c3

## 10.0.1

### Android

- (FIX) Purchases were reported incorrectly (See #967)

## 10.0.0

This release improves greatly the plugin's support of auto-renewing subscriptions, with features including discounts, subscription groups, billing periods, billing management, application receipts, plus some neat additions to the API. Here's the detail.

**Important**: New minimal system requirements for Apple devices is now **XCode 10.2** (for support of Discount Offers on iOS and OSX).

### store.update()

The new API method `store.update()` is a lightweight version of `store.refresh()`. It performs a similar function but guarantees never to ask for the user's password.

This new method is recommended to call whenever your user enters the Store screen (to ensure the most up-to-date prices are being displayed) or account status screen (to ensure subscriptions or ownership status are up-to-date as well).

See https://github.com/j3k0/cordova-plugin-purchase/blob/master/doc/api.md#-storeupdate for details.

### Discount offers

The plugin now has full support for introductory offers and discounts for subscriptions.

Product's `introPrice*` and `discounts.*` fields contain details about available discounts.

See the related product attributes for details: https://github.com/j3k0/cordova-plugin-purchase/blob/master/doc/api.md#storeproduct-public-attributes

### Subscription groups on iOS

`product.group` is now filled automatically for iOS subscription product.

### Billing period fields

2 new fields are now exposed for subscription products: `billingPeriod` and `billingPeriodUnit`. They give you access to the billing cycle definition for the subscription. See the product attributes for details: https://github.com/j3k0/cordova-plugin-purchase/blob/master/doc/api.md#storeproduct-public-attributes

### Manage billing

On iOS and Android, the new `store.manageBilling()` call will open the AppStore / Google Play page where the user can update his/her payment details (like the credit card associated with their account).

For example, you can now provide a direct link to this screen to a user which subscription renewal failed.

### Application receipt

Better support for application receipts for iOS. A `product` whose type is `store.APPLICATION` is created for you. It can be validated to update data for all products based on the receipt.

### Parse `collection` from receipt validator

When the receipt validator returns a `collection` field, it will be used to fill any field of the products. A collection is a map whose keys are product identifiers and values an object with fields to set.

Example: `{..., "collection": { "my_subscription": { "expiryDate": "2019-12-01T10:00Z" } }`

### New error codes

New error codes than have been introduced since iOS 11 are now reported, instead of a generic error code.

* `store.ERR_PRODUCT_NOT_AVAILABLE` -- Error code indicating that the requested product is not available in the store.
* `store.ERR_CLOUD_SERVICE_PERMISSION_DENIED` -- Error code indicating that the user has not allowed access to Cloud service information.
* `store.ERR_CLOUD_SERVICE_NETWORK_CONNECTION_FAILED` -- Error code indicating that the device could not connect to the network.
* `store.ERR_CLOUD_SERVICE_REVOKED` -- Error code indicating that the user has revoked permission to use this cloud service.
* `store.ERR_PRIVACY_ACKNOWLEDGEMENT_REQUIRED` -- Error code indicating that the user has not yet acknowledged Apple’s privacy policy for Apple Music.
* `store.ERR_UNAUTHORIZED_REQUEST_DATA` -- Error code indicating that the app is attempting to use a property for which it does not have the required entitlement.
* `store.ERR_INVALID_OFFER_IDENTIFIER` -- Error code indicating that the offer identifier is invalid.
* `store.ERR_INVALID_OFFER_PRICE` -- Error code indicating that the price you specified in App Store Connect is no longer valid.
* `store.ERR_INVALID_SIGNATURE` -- Error code indicating that the signature in a payment discount is not valid.
* `store.ERR_MISSING_OFFER_PARAMS` -- Error code indicating that parameters are missing in a payment discount.

### Fixes and minor updates

- (ios) Set applicationUsername in purchase requests
- (ios) Don't cache appStoreReceipt in localStorage
- (all) Fully restore the state of a product when purchase has been cancelled
- (all) Watch and verify expired subscriptions
- (all) Add `store.getApplicationUsername()`
- (all) Add `store.platform` (apple, google or windows)
- (android) Fix reporting purchase cancellation
- (ios,osx) Remove support for XCode 9
- update typescript

## 9.0.0

### Android full rewrite

The native side has be re-implemented using the Billing Library v2. We wiped out the old code completely.

If your app follows all implementation recommendations, you shouldn't have anything to change in your application. In particular:

1. Finish approved transactions with `.finish()`, optionally after receipt validation.
2. Be ready to handle purchase events as soon as the application starts.

Those steps were already required on iOS, they're now as well on Android.

Some explanation can be found on Android Billing Library release notes: https://developer.android.com/google/play/billing/billing_library_releases_notes#release-2_0

- Google now requires apps to *acknowledge* purchases (which is done by calling `finish()`).
- Google Play now supports Pending Transactions, which will can be handled on a subsequent application startup (potentially on a different device).

More at the link above.

### store.applicationUsername

For the same reason as above. The new API ensure `applicationUsername` can be made available to the plugin whenever needed. A nice side effect is that it will now be added to all receipt validation requests (before, it was only there at purchase time).

See https://github.com/j3k0/cordova-plugin-purchase/blob/master/doc/api.md#storeapplicationusername for details.

### subscription groups

`product.group` now contains the name of the group a subscription product is a member of (default to `"default"`).

Only 1 product in a subscription group can be owned. On Android, purchasing a new subscription in the same group will replace the existing active one (if any).

### store.developerPayload

`developerPayload` used to be set at purchase time (as additional data, but this won't work anymore with the new Android Billing Library (with Pending Transactions), thus the introduction of this new API.

See https://github.com/j3k0/cordova-plugin-purchase/blob/master/doc/api.md#storedeveloperpayload for details.

### store.developerName

An optional string of developer profile name. This value can be used for payment risk evaluation (Android only).

See https://github.com/j3k0/cordova-plugin-purchase/blob/master/doc/api.md#storedevelopername

### General

- `cordova-plugin-purchase` is now the official name for the plugin
- Fix: Typescript definitions

## 8.1.1

### (android/windows) Auto-retry failed initialization

 * Ported the auto-retry-initialization logic from the iOS implementation to android and windows.

_Contributor: Jean-Christophe Hoelt_

### Documentation

A lot of minor improvements to the documentation.

## 8.1.0

### macOS support

 * macOS In-App Purchase is not supported. It shares most of the iOS implementation.
 * The implementation is 100% compatible with iOS.

_Contributor: Giuseppe La Torre_

### Disable Hosted Content (Apple)

You can now omit automatic downloading of hosted content by setting the `disableHostedContent` store flag, for example:

```js
    store.disableHostedContent = true;
```

_Contributor: Dave Alden_

### Android ANR fix

 * Backported some code from frostwire that fixes an occasional ANR at startup in `IabHelper`.

_Contributors: Jean-Christophe Hoelt, Dave Alden_

## 8.0.0

### Microsoft Window UWP Support

With the addition of the UWP support, you can now target Windows 10, XBox and Windows 10 Mobile. All product types are supported: Subscriptions, Consumables and Non-Consumables.

Thanks to SimPlan for co-funding this feature!

### Introductory Prices

Support for Introductory Prices have been added to iOS, Android and Windows.

New fields added to product objects:

 - `product.introPrice` - Localized introductory price, with currency symbol
 - `product.introPriceMicros` - Introductory price in micro-units (divide by 1000000 to get numeric price)
 - `product.introPriceNumberOfPeriods` - number of periods the introductory price is available
 - `product.introPriceSubscriptionPeriod` - Period for the introductory price ("Day", "Week", "Month" or "Year")
 - `product.introPricePaymentMode` - Payment mode for the introductory price ("PayAsYouGo", "UpFront", or "FreeTrial")
 - `product.ineligibleForIntroPrice` - True when a trial or introductory price has been applied to a subscription. Only available after receipt validation. Available only on iOS

### Refresh Receipt from validation server (iOS)

Validation servers can now inform the client that the most up-to-date receipt have been used. On iOS, the plugin had to refresh the receipt when the subscription expired, thus opening the AppStore password popup for the user. This can now be prevented by returning the `latestReceipt` from the validation server.

### Remove iOS 6 support

Support for `receipt.forTransaction` has been dropped. Per-transaction receipts were a thing prior to iOS 7. Everyone now uses per-application receipts.

### Subscription Expiry Date

Two new fields have been added to subscription products:

 - `product.expiryDate` - Latest known expiry date for a subscription (a javascript Date)
 - `product.lastRenewalDate - Latest date a subscription was renewed (a javascript Date)

Those are filled using data from the local receipt on Android and Windows. For iOS, it has to be returned by the receipt validation server (other platform will also update the value based on what the server returns).

### Compatibility

This version has been tested with the following cordova platforms versions.

 * cordova-android 6.4.0, 7.1.0, 7.1.4, 8.0.0.
    * 2 versions are known to fail: 7.1.1 and 7.1.2, a bug fix in cordova-android@7.1.1 created other issues, like breaking a few plugins installation (including this one).
 * cordova-ios 4.5.5 and 5.0.1
 * cordova-osx 4.5.5 and 5.0.0
 * cordova-windows 7.0.0
 * cordova 7.1.0, 8.1.2, 9.0.0
