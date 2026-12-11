import { useEffect, type CSSProperties } from 'react';
import { PurchaseUI, PurchaseUIController } from '../core.js';
import { usePurchaseUI } from '../hooks.js';
import { formatDate, formatPhase, mainPhase } from '../format.js';
import { injectStyles } from '../styles.js';
import { schemeClass, themeToStyle, type ColorScheme, type PurchaseUITheme } from '../theme.js';

export interface ActiveSubscriptionProps {
  /** Show the "Manage subscription" button. Default: true */
  showManageButton?: boolean;
  /** Shown when there's no subscription. Default: renders the "no subscription" card */
  showWhenInactive?: boolean;
  theme?: Partial<PurchaseUITheme>;
  colorScheme?: ColorScheme;
  className?: string;
  style?: CSSProperties;
  controller?: PurchaseUIController;
  /** @internal rendered inside SubscriptionView (theme provided by the parent) */
  embedded?: boolean;
}

/**
 * Status card for the user's current subscription: plan, renewal/expiry date,
 * unlocked entitlements and a button to manage the subscription on the store.
 */
export function ActiveSubscription(props: ActiveSubscriptionProps) {
  const {
    showManageButton = true, showWhenInactive = true, theme, colorScheme,
    className = '', style, controller = PurchaseUI, embedded,
  } = props;
  useEffect(injectStyles, []);
  const state = usePurchaseUI(controller);
  const labels = controller.labels;
  const entitlementLabels = controller.entitlementLabels;
  const active = state.activeSubscription;

  const rootClass = embedded ? '' : 'cdvp-root' + schemeClass(colorScheme) + ' ';
  const rootStyle = embedded ? style : { ...themeToStyle(theme), ...style };

  if (!active) {
    if (!showWhenInactive) return null;
    return (
      <div className={`${rootClass}cdvp-active is-none ${className}`} style={rootStyle}>
        <div className="cdvp-active-status">{state.ready ? labels.noSubscription : labels.loading}</div>
      </div>
    );
  }

  const phase = mainPhase(active.product?.offers[0]);
  const cancelled = active.willRenew === false;
  const status = active.pending ? labels.processing : labels.active;
  const date = active.expiryDate
    ? `${cancelled ? labels.expiresOn : labels.renewsOn} ${formatDate(active.expiryDate)}`
    : '';
  const meta = [date, phase && formatPhase(phase, labels)].filter(Boolean).join(' · ');

  return (
    <div
      className={`${rootClass}cdvp-active${cancelled ? ' is-cancelled' : ''}${active.pending ? ' is-pending' : ''} ${className}`}
      style={rootStyle}
    >
      <div className="cdvp-active-status">{status}</div>
      <div className="cdvp-active-title">{active.product?.title || active.id}</div>
      {meta && <div className="cdvp-active-meta">{meta}</div>}
      {active.entitlements.length > 0 && (
        <div className="cdvp-chips">
          {active.entitlements.map(e => (
            <span key={e} className="cdvp-chip">{entitlementLabels[e]?.label ?? e}</span>
          ))}
        </div>
      )}
      {showManageButton && (
        <button type="button" className="cdvp-secondary-btn" onClick={() => controller.manageSubscriptions()}>
          {labels.manageSubscription}
        </button>
      )}
    </div>
  );
}
