import { useEffect, useMemo, useState, type CSSProperties } from 'react';
import { PurchaseUI, PurchaseUIController } from '../core.js';
import { usePurchaseUI } from '../hooks.js';
import { formatIntro, formatPer, formatPhase, mainPhase } from '../format.js';
import { injectStyles } from '../styles.js';
import { schemeClass, themeToStyle, type ColorScheme, type PurchaseUITheme } from '../theme.js';
import type { Offer, SubscriptionProduct } from '../types.js';
import { ActiveSubscription } from './ActiveSubscription.js';

export interface SubscriptionViewProps {
  /** URL of your terms & conditions (shown in the footer) */
  termsUrl?: string;
  /** Show "Restore purchases" when there's no active subscription. Default: true */
  showRestorePurchase?: boolean;
  /** Called after a purchase made from this view completes */
  onPurchaseComplete?: (product: SubscriptionProduct) => void;
  /** Product selected when the view opens. Default: the first product not owned */
  defaultProductId?: string;
  theme?: Partial<PurchaseUITheme>;
  colorScheme?: ColorScheme;
  className?: string;
  style?: CSSProperties;
  controller?: PurchaseUIController;
}

type Mode = 'view-active' | 'select-plan';

/**
 * Subscription paywall, presented as a modal sheet.
 *
 * Mount it once near the root of the app, then call
 * `PurchaseUI.presentSubscriptionView()` from anywhere.
 */
export function SubscriptionView(props: SubscriptionViewProps) {
  const {
    termsUrl, showRestorePurchase = true, onPurchaseComplete, defaultProductId,
    theme, colorScheme, className = '', style, controller = PurchaseUI,
  } = props;
  useEffect(injectStyles, []);
  const state = usePurchaseUI(controller);
  const labels = controller.labels;
  const entitlementLabels = controller.entitlementLabels;

  const products = useMemo(() => state.products.filter(p => p.product && p.product.offers.length > 0), [state.products]);
  const active = state.activeSubscription;

  const [mode, setMode] = useState<Mode>('select-plan');
  const [selectedId, setSelectedId] = useState<string>();
  const [selectedOfferId, setSelectedOfferId] = useState<string>();

  // Reset the view each time it opens
  useEffect(() => {
    if (!state.visible) return;
    setMode(controller.getActiveSubscription() ? 'view-active' : 'select-plan');
    setSelectedId(undefined);
    setSelectedOfferId(undefined);
  }, [state.visible, controller]);

  // Purchase completion callback
  useEffect(() => {
    if (!onPurchaseComplete) return;
    return controller.on('purchaseComplete', onPurchaseComplete);
  }, [controller, onPurchaseComplete]);

  // Escape closes; lock background scroll while open
  useEffect(() => {
    if (!state.visible || typeof document === 'undefined') return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') controller.dismissSubscriptionView(); };
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    document.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = overflow;
      document.removeEventListener('keydown', onKey);
    };
  }, [state.visible, controller]);

  if (!state.visible) return null;

  const fallback = products.find(p => p.id === defaultProductId) ?? products.find(p => !p.owned) ?? products[0];
  const selected = products.find(p => p.id === selectedId) ?? fallback;
  const offers = selected?.product?.offers ?? [];
  const selectedOffer: Offer | undefined = offers.find(o => o.id === selectedOfferId) ?? offers[0];
  const allEntitlements = Array.from(new Set(products.flatMap(p => p.entitlements)));

  const close = () => controller.dismissSubscriptionView();
  const isCurrent = !!selected && active?.id === selected.id;
  const busy = state.pending || state.restoring;
  const showActive = mode === 'view-active' && !!active;

  const ctaLabel = state.pending ? labels.processing
    : state.restoring ? labels.restoring
      : isCurrent ? labels.currentPlan
        : active ? labels.changePlan
          : labels.subscribe;

  return (
    <div
      className={`cdvp-root${schemeClass(colorScheme)} cdvp-overlay ${className}`}
      style={{ ...themeToStyle(theme), ...style }}
      onClick={e => { if (e.target === e.currentTarget) close(); }}
    >
      <div className="cdvp-sheet" role="dialog" aria-modal="true" aria-labelledby="cdvp-title">

        <header className="cdvp-header">
          <h2 id="cdvp-title" className="cdvp-title">{showActive ? labels.currentSubscription : labels.title}</h2>
          {!showActive && active
            ? <button type="button" className="cdvp-link" onClick={() => setMode('view-active')}>{labels.back}</button>
            : <button type="button" className="cdvp-link" onClick={close}>{labels.close}</button>}
        </header>

        {state.lastError && (
          <div className="cdvp-error" role="alert">
            <span>{state.lastError.message}</span>
            <button type="button" className="cdvp-link" aria-label={labels.close} onClick={() => controller.clearError()}>✕</button>
          </div>
        )}

        {showActive ? (
          <>
            <div className="cdvp-body">
              <div className="cdvp-section">
                <ActiveSubscription controller={controller} embedded />
              </div>
            </div>
            {products.length > 1 && (
              <footer className="cdvp-footer">
                <button type="button" className="cdvp-cta" onClick={() => setMode('select-plan')}>{labels.changePlan}</button>
              </footer>
            )}
          </>
        ) : (
          <>
            <div className="cdvp-body">
              {products.length === 0 ? (
                <div className="cdvp-message">{state.ready ? labels.noProducts : labels.loading}</div>
              ) : (
                <>
                  <div className="cdvp-carousel" role="radiogroup">
                    {products.map(p => (
                      <ProductCard
                        key={p.id}
                        item={p}
                        isSelected={p.id === selected?.id}
                        isCurrent={p.id === active?.id}
                        labels={labels}
                        onSelect={() => { setSelectedId(p.id); setSelectedOfferId(undefined); }}
                      />
                    ))}
                  </div>

                  {offers.length > 1 && (
                    <div className="cdvp-section">
                      <h3 className="cdvp-section-title">{labels.billingOptions}</h3>
                      <div className="cdvp-options" role="radiogroup">
                        {offers.map(o => {
                          const intro = formatIntro(o, labels);
                          const main = mainPhase(o);
                          return (
                            <button
                              type="button" role="radio" key={o.id}
                              aria-checked={o.id === selectedOffer?.id}
                              className={'cdvp-option' + (o.id === selectedOffer?.id ? ' is-selected' : '')}
                              onClick={() => setSelectedOfferId(o.id)}
                            >
                              <div className="cdvp-option-main">{main ? formatPhase(main, labels) : o.id}</div>
                              {intro && <div className="cdvp-option-sub">{intro}…</div>}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {allEntitlements.length > 0 && (
                    <div className="cdvp-section">
                      <h3 className="cdvp-section-title">{labels.includes}</h3>
                      <ul className="cdvp-features">
                        {allEntitlements.map(e => {
                          const included = !!selected?.entitlements.includes(e);
                          const label = entitlementLabels[e];
                          return (
                            <li key={e} className={'cdvp-feature' + (included ? '' : ' is-excluded')}>
                              <span className="cdvp-check" aria-hidden="true">{included ? '✓' : '✕'}</span>
                              <div>
                                <div className="cdvp-feature-label">{label?.label ?? e}</div>
                                {label?.detail && <div className="cdvp-feature-detail">{label.detail}</div>}
                              </div>
                            </li>
                          );
                        })}
                      </ul>
                    </div>
                  )}
                </>
              )}
            </div>

            <footer className="cdvp-footer">
              <button
                type="button"
                className="cdvp-cta"
                disabled={!selectedOffer || busy || isCurrent || !selectedOffer.canPurchase}
                onClick={() => selectedOffer && controller.order(selectedOffer)}
              >
                {busy && <span className="cdvp-spinner" aria-hidden="true" />}
                {ctaLabel}
              </button>
              {((showRestorePurchase && !active) || termsUrl) && (
                <div className="cdvp-footer-links">
                  {showRestorePurchase && !active && (
                    <button type="button" className="cdvp-link" disabled={busy} onClick={() => controller.restorePurchases()}>
                      {state.restoring ? labels.restoring : labels.restore}
                    </button>
                  )}
                  {termsUrl && <a href={termsUrl} target="_blank" rel="noopener noreferrer">{labels.terms}</a>}
                </div>
              )}
            </footer>
          </>
        )}
      </div>
    </div>
  );
}

function ProductCard(props: {
  item: SubscriptionProduct;
  isSelected: boolean;
  isCurrent: boolean;
  labels: PurchaseUIController['labels'];
  onSelect: () => void;
}) {
  const { item, isSelected, isCurrent, labels, onSelect } = props;
  const product = item.product!;
  const offer = product.offers[0];
  const main = mainPhase(offer);
  const intro = formatIntro(offer, labels);
  return (
    <button
      type="button"
      role="radio"
      aria-checked={isSelected}
      className={'cdvp-card' + (isSelected ? ' is-selected' : '')}
      onClick={onSelect}
    >
      <span className="cdvp-radio" aria-hidden="true" />
      {isCurrent && <span className="cdvp-badge">{labels.currentPlan}</span>}
      <span className="cdvp-card-title">{product.title || product.id}</span>
      {intro && <span className="cdvp-intro">{intro}</span>}
      {main && (
        <span className="cdvp-price">
          <span className="cdvp-price-amount">{main.price}</span>
          <span className="cdvp-price-per">{formatPer(main.billingPeriod)}</span>
        </span>
      )}
      {product.description && <span className="cdvp-card-desc">{product.description}</span>}
    </button>
  );
}
