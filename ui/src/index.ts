/**
 * cdv-purchase-react-ui — batteries-included subscription UI for
 * cordova-plugin-purchase (Cordova) and capacitor-plugin-cdv-purchase (Capacitor).
 *
 * @example
 * import { store } from 'capacitor-plugin-cdv-purchase';
 * import { PurchaseUI, SubscriptionView, useEntitlement } from 'cdv-purchase-react-ui';
 *
 * PurchaseUI.initialize({
 *   store,
 *   platforms: ['test'],
 *   products: [
 *     { id: 'basic_monthly', entitlements: ['basic'] },
 *     { id: 'premium_monthly', entitlements: ['basic', 'premium'] },
 *   ],
 *   entitlementLabels: { basic: { label: 'Basic' }, premium: { label: 'Premium' } },
 * });
 *
 * function App() {
 *   const premium = useEntitlement('premium');
 *   return <>
 *     <button onClick={() => PurchaseUI.presentSubscriptionView()}>Subscribe</button>
 *     <SubscriptionView termsUrl="https://example.com/terms" />
 *   </>;
 * }
 */
export { PurchaseUI, PurchaseUIController, defaultLabels } from './core';
export { usePurchaseUI, useEntitlement } from './hooks';
export { SubscriptionView, type SubscriptionViewProps } from './components/SubscriptionView';
export { ActiveSubscription, type ActiveSubscriptionProps } from './components/ActiveSubscription';
export { themeToStyle, type PurchaseUITheme, type ColorScheme } from './theme';
export { injectStyles, styles } from './styles';
export { formatPhase, formatIntro, formatDuration, formatPer, formatDate, mainPhase } from './format';
export type * from './types';
