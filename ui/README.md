# cdv-purchase-react-ui

Batteries-included subscription UI for React apps using
[cordova-plugin-purchase](https://github.com/j3k0/cordova-plugin-purchase)
(Cordova) or `capacitor-plugin-cdv-purchase` (Capacitor). It's the web
counterpart of `react-native-iaptic`'s `IapticSubscriptionView`.

- **Paywall** (`<SubscriptionView>`): a modal sheet with a product carousel, intro and free-trial pricing, billing options, a feature comparison, purchase, restore and terms
- **Status card** (`<ActiveSubscription>`): the current plan, its renewal or expiry date, unlocked features, and a "Manage subscription" button
- **Entitlements**: `PurchaseUI.checkEntitlement('premium')` and the `useEntitlement('premium')` hook
- **Lifecycle**: runs approved → verify → verified → finish for you (opt out with `autoFinish: false`)
- **No runtime dependency on the plugin**: you pass the `store` object, so the same package works with Cordova and Capacitor
- **Theming** with CSS custom properties or a `theme` prop (same fields as `IapticTheme`); light, dark or auto color scheme
- **React ≥ 17**, no other dependencies

## Usage

```tsx
import { store, Platform } from 'capacitor-plugin-cdv-purchase'; // Cordova: CdvPurchase.store
import { PurchaseUI, SubscriptionView, ActiveSubscription, useEntitlement } from 'cdv-purchase-react-ui';

// Once, at startup
PurchaseUI.initialize({
  store,
  platforms: [Platform.APPLE_APPSTORE, Platform.GOOGLE_PLAY],
  validator: new CdvPurchase.Iaptic({ appName: 'my.app', apiKey: '...' }).validator,
  products: [
    { id: 'basic_monthly', entitlements: ['basic'] },
    { id: 'premium_monthly', entitlements: ['basic', 'premium'] },
  ],
  entitlementLabels: {
    basic: { label: 'Basic Access', detail: 'The essentials' },
    premium: { label: 'Premium Access', detail: 'All premium features' },
  },
});

function App() {
  const premium = useEntitlement('premium');
  return (
    <>
      <ActiveSubscription />
      <button onClick={() => PurchaseUI.presentSubscriptionView()}>Subscribe</button>
      {premium && <PremiumFeature />}
      {/* Mount once, near the root */}
      <SubscriptionView termsUrl="https://example.com/terms" theme={{ primaryColor: '#ff7a00' }} />
    </>
  );
}
```

## Offline development with the test platform

Use `platforms: [Platform.TEST]` to develop the whole flow in a browser, with no
store and no network. Products get mock metadata from their `test` field:

```ts
{ id: 'premium_monthly', entitlements: ['basic', 'premium'],
  test: { title: 'Premium', description: '...', pricing: { price: '$6.99', currency: 'USD', priceMicros: 6990000 } } }
```

The test adapter asks for confirmation with `prompt()` (type `Y` to buy, `E` to
simulate an error) and validates receipts locally. Purchases are kept in memory
only.

## API

| | |
|---|---|
| `PurchaseUI.initialize(config)` | Register products, set up the lifecycle, initialize the store |
| `PurchaseUI.checkEntitlement(key)` / `listEntitlements()` | Entitlements unlocked by owned products |
| `PurchaseUI.getActiveSubscription()` | The owned product with the most entitlements |
| `PurchaseUI.presentSubscriptionView()` / `dismissSubscriptionView()` | Show or hide the paywall |
| `PurchaseUI.order(offer)`, `restorePurchases()`, `manageSubscriptions()` | Actions |
| `PurchaseUI.on('change' \| 'purchaseComplete' \| 'entitlementsChange' \| 'error', fn)` | Events; returns the unsubscribe function |
| `usePurchaseUI()` | Snapshot of the whole state (products, pending, restoring, errors…) |
| `useEntitlement(key)` | `true` when unlocked |

UI strings can be overridden with `labels` in the config (English defaults).

## Theming

Pass `theme={{ primaryColor, backgroundColor, textColor, secondaryTextColor, borderColor, successColor, warningColor, errorColor, radius, fontFamily }}`,
or set the variables in CSS:

```css
.cdvp-root { --cdvp-primary: #ff7a00; --cdvp-radius: 12px; }
```

`colorScheme="dark" | "auto"` switches to the dark palette.

## Types

Types come from the global `CdvPurchase` namespace. Capacitor apps get it by
importing `capacitor-plugin-cdv-purchase`. Cordova apps get it from
`cordova-plugin-purchase/www/store.d.ts`.

## Development

```sh
npm run build       # tsc → dist/
npm run typecheck   # sources + tests
npm test            # jest (jsdom), against the plugin's www/store.js on the test platform
```

Types and the store come from the monorepo's `../www/store.d.ts` and `../www/store.js`.
CI: the `ui` job in `.github/workflows/test.yml`.

Example app: `capacitor-purchase-examples/react-ui` (separate repository).
