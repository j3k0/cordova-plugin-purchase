/**
 * Stylesheet for the components, injected once into <head> on first render
 * (or explicitly with injectStyles()). Everything is scoped under `.cdvp-*`
 * classes and driven by CSS custom properties (see theme.ts).
 */

const DARK_VARS = `
  --cdvp-bg: #16181d;
  --cdvp-surface: #1f2229;
  --cdvp-text: #f3f4f6;
  --cdvp-text-muted: #9ca3af;
  --cdvp-border: #2e323b;
  --cdvp-backdrop: rgba(0, 0, 0, .6);
`;

export const styles = `
.cdvp-root {
  --cdvp-primary: #007aff;
  --cdvp-secondary: #5856d6;
  --cdvp-bg: #ffffff;
  --cdvp-surface: #f7f8fa;
  --cdvp-text: #1a1a1a;
  --cdvp-text-muted: #6b7280;
  --cdvp-border: #e7e8ec;
  --cdvp-success: #22a55b;
  --cdvp-warning: #f59e0b;
  --cdvp-error: #ef4444;
  --cdvp-backdrop: rgba(15, 23, 42, .5);
  --cdvp-radius: 18px;
  --cdvp-font: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
  font-family: var(--cdvp-font);
  color: var(--cdvp-text);
  -webkit-font-smoothing: antialiased;
  box-sizing: border-box;
}
.cdvp-root *, .cdvp-root *::before, .cdvp-root *::after { box-sizing: inherit; }
.cdvp-root.cdvp-dark { ${DARK_VARS} }
@media (prefers-color-scheme: dark) { .cdvp-root.cdvp-auto { ${DARK_VARS} } }

/* ─── Overlay & sheet ─── */
.cdvp-overlay {
  position: fixed; inset: 0; z-index: 10000;
  display: flex; align-items: flex-end; justify-content: center;
  background: var(--cdvp-backdrop);
  animation: cdvp-fade .2s ease-out;
}
.cdvp-sheet {
  width: 100%; max-width: 34rem; max-height: 92vh; max-height: 92dvh;
  display: flex; flex-direction: column;
  background: var(--cdvp-bg);
  border-radius: var(--cdvp-radius) var(--cdvp-radius) 0 0;
  box-shadow: 0 -10px 40px rgba(0, 0, 0, .2);
  animation: cdvp-slide .28s cubic-bezier(.2, .8, .2, 1);
  padding-bottom: env(safe-area-inset-bottom);
}
@media (min-width: 640px) and (min-height: 600px) {
  .cdvp-overlay { align-items: center; padding: 2rem; }
  .cdvp-sheet { border-radius: var(--cdvp-radius); padding-bottom: 0; }
}
@keyframes cdvp-fade { from { opacity: 0; } to { opacity: 1; } }
@keyframes cdvp-slide { from { transform: translateY(40px); opacity: 0; } to { transform: none; opacity: 1; } }

.cdvp-header {
  display: flex; align-items: center; justify-content: space-between; gap: 1rem;
  padding: 1.25rem 1.5rem .75rem;
}
.cdvp-title { margin: 0; font-size: 1.5rem; font-weight: 700; letter-spacing: -.02em; }
.cdvp-link {
  appearance: none; border: 0; background: none; cursor: pointer; padding: .4rem .2rem;
  font: inherit; font-size: 1rem; font-weight: 500; color: var(--cdvp-primary);
}
.cdvp-link:disabled { opacity: .4; cursor: default; }
.cdvp-body { overflow-y: auto; padding: .25rem 0 1rem; -webkit-overflow-scrolling: touch; }
.cdvp-section { padding: 0 1.5rem; }
.cdvp-section-title {
  margin: 1.25rem 0 .6rem; font-size: .8rem; font-weight: 700;
  text-transform: uppercase; letter-spacing: .06em; color: var(--cdvp-text-muted);
}
.cdvp-message { padding: 2rem 1.5rem; text-align: center; color: var(--cdvp-text-muted); }

/* ─── Product carousel ─── */
.cdvp-carousel {
  display: flex; gap: .75rem; overflow-x: auto; scroll-snap-type: x mandatory;
  padding: .5rem 1.5rem .75rem; scrollbar-width: none;
}
.cdvp-carousel::-webkit-scrollbar { display: none; }
.cdvp-card {
  position: relative; flex: 0 0 72%; min-width: 14rem; max-width: 18rem; scroll-snap-align: center;
  appearance: none; text-align: left; cursor: pointer; font: inherit; color: inherit;
  display: flex; flex-direction: column; gap: .35rem;
  padding: 1.1rem 1.1rem 1rem;
  background: var(--cdvp-bg);
  border: 2px solid var(--cdvp-border);
  border-radius: var(--cdvp-radius);
  box-shadow: 0 2px 10px rgba(0, 0, 0, .06);
  transition: border-color .15s, box-shadow .15s, transform .15s;
}
.cdvp-carousel > .cdvp-card:only-child { flex-basis: 100%; max-width: none; }
.cdvp-card:hover { transform: translateY(-1px); }
.cdvp-card.is-selected {
  border-color: var(--cdvp-primary);
  box-shadow: 0 6px 22px color-mix(in srgb, var(--cdvp-primary) 22%, transparent);
}
.cdvp-card-title { font-size: 1.15rem; font-weight: 700; padding-right: 1.5rem; }
.cdvp-price { display: flex; align-items: baseline; gap: .15rem; color: var(--cdvp-primary); }
.cdvp-price-amount { font-size: 1.6rem; font-weight: 800; letter-spacing: -.02em; }
.cdvp-price-per { font-size: .95rem; font-weight: 600; opacity: .8; }
.cdvp-intro { font-size: .82rem; font-weight: 600; color: var(--cdvp-success); }
.cdvp-card-desc { font-size: .85rem; line-height: 1.4; color: var(--cdvp-text-muted); }
.cdvp-radio {
  position: absolute; top: 1rem; right: 1rem; width: 1.3rem; height: 1.3rem;
  border-radius: 50%; border: 2px solid var(--cdvp-border);
  display: flex; align-items: center; justify-content: center;
}
.cdvp-card.is-selected .cdvp-radio { border-color: var(--cdvp-primary); background: var(--cdvp-primary); }
.cdvp-card.is-selected .cdvp-radio::after { content: ""; width: .45rem; height: .45rem; border-radius: 50%; background: #fff; }
.cdvp-badge {
  align-self: flex-start; font-size: .68rem; font-weight: 700; text-transform: uppercase; letter-spacing: .06em;
  color: #fff; background: var(--cdvp-success); border-radius: 999px; padding: .2rem .6rem;
}

/* ─── Billing options ─── */
.cdvp-options { display: flex; flex-wrap: wrap; gap: .5rem; }
.cdvp-option {
  appearance: none; cursor: pointer; font: inherit; color: inherit; text-align: left;
  flex: 1 1 8rem; padding: .6rem .8rem; border-radius: 12px;
  border: 1.5px solid var(--cdvp-border); background: var(--cdvp-bg);
}
.cdvp-option.is-selected {
  border-color: var(--cdvp-primary);
  background: color-mix(in srgb, var(--cdvp-primary) 8%, var(--cdvp-bg));
}
.cdvp-option-main { font-weight: 600; font-size: .92rem; }
.cdvp-option-sub { font-size: .76rem; color: var(--cdvp-text-muted); margin-top: .15rem; }

/* ─── Features (entitlements) ─── */
.cdvp-features { list-style: none; margin: 0; padding: 0; display: grid; gap: .55rem; }
.cdvp-feature { display: flex; align-items: flex-start; gap: .7rem; transition: opacity .15s; }
.cdvp-feature.is-excluded { opacity: .4; }
.cdvp-check {
  flex: 0 0 auto; width: 1.4rem; height: 1.4rem; border-radius: 50%;
  display: flex; align-items: center; justify-content: center;
  font-size: .78rem; font-weight: 800; color: #fff; background: var(--cdvp-success);
}
.cdvp-feature.is-excluded .cdvp-check { background: var(--cdvp-text-muted); }
.cdvp-feature-label { font-weight: 600; font-size: .95rem; }
.cdvp-feature-detail { font-size: .82rem; color: var(--cdvp-text-muted); margin-top: .1rem; }

/* ─── Footer ─── */
.cdvp-footer {
  padding: .9rem 1.5rem 1.1rem; border-top: 1px solid var(--cdvp-border);
  display: flex; flex-direction: column; gap: .6rem;
}
.cdvp-cta {
  appearance: none; border: 0; cursor: pointer; width: 100%;
  font: inherit; font-size: 1.05rem; font-weight: 700; color: #fff;
  padding: .95rem 1rem; border-radius: 14px;
  background: var(--cdvp-primary);
  box-shadow: 0 8px 20px color-mix(in srgb, var(--cdvp-primary) 30%, transparent);
  display: flex; align-items: center; justify-content: center; gap: .6rem;
  transition: filter .15s, transform .05s;
}
.cdvp-cta:hover:not(:disabled) { filter: brightness(1.06); }
.cdvp-cta:active:not(:disabled) { transform: scale(.99); }
.cdvp-cta:disabled { cursor: default; opacity: .55; box-shadow: none; }
.cdvp-secondary-btn {
  appearance: none; cursor: pointer; width: 100%;
  font: inherit; font-size: .95rem; font-weight: 600; color: var(--cdvp-primary);
  padding: .75rem 1rem; border-radius: 12px;
  border: 1.5px solid var(--cdvp-primary); background: transparent;
}
.cdvp-footer-links { display: flex; justify-content: center; gap: 1.25rem; font-size: .85rem; }
.cdvp-footer-links a { color: var(--cdvp-text-muted); text-decoration: none; padding: .4rem .2rem; }
.cdvp-footer-links .cdvp-link { font-size: .85rem; color: var(--cdvp-text-muted); }
.cdvp-spinner {
  width: 1rem; height: 1rem; border-radius: 50%;
  border: 2px solid rgba(255, 255, 255, .4); border-top-color: #fff;
  animation: cdvp-spin .8s linear infinite;
}
@keyframes cdvp-spin { to { transform: rotate(360deg); } }

.cdvp-error {
  margin: 0 1.5rem .75rem; padding: .6rem .8rem; border-radius: 10px;
  display: flex; align-items: flex-start; gap: .5rem;
  font-size: .85rem; color: var(--cdvp-error);
  background: color-mix(in srgb, var(--cdvp-error) 10%, var(--cdvp-bg));
  border: 1px solid color-mix(in srgb, var(--cdvp-error) 30%, transparent);
}
.cdvp-error > span { flex: 1; }
.cdvp-error .cdvp-link { color: inherit; padding: 0 .2rem; }

/* ─── Active subscription card ─── */
.cdvp-active {
  display: flex; flex-direction: column; gap: .5rem;
  padding: 1.1rem 1.2rem; border-radius: var(--cdvp-radius);
  background: var(--cdvp-surface); border: 1px solid var(--cdvp-border);
}
.cdvp-active-status {
  display: flex; align-items: center; gap: .4rem;
  font-size: .75rem; font-weight: 700; text-transform: uppercase; letter-spacing: .06em;
  color: var(--cdvp-success);
}
.cdvp-active-status::before { content: ""; width: .5rem; height: .5rem; border-radius: 50%; background: currentColor; }
.cdvp-active.is-cancelled .cdvp-active-status { color: var(--cdvp-warning); }
.cdvp-active.is-pending .cdvp-active-status { color: var(--cdvp-warning); }
.cdvp-active.is-none .cdvp-active-status { color: var(--cdvp-text-muted); }
.cdvp-active-title { font-size: 1.2rem; font-weight: 700; }
.cdvp-active-meta { font-size: .88rem; color: var(--cdvp-text-muted); }
.cdvp-chips { display: flex; flex-wrap: wrap; gap: .4rem; margin: .2rem 0 .3rem; }
.cdvp-chip {
  font-size: .75rem; font-weight: 600; padding: .25rem .65rem; border-radius: 999px;
  color: var(--cdvp-primary);
  background: color-mix(in srgb, var(--cdvp-primary) 12%, transparent);
}

@media (prefers-reduced-motion: reduce) {
  .cdvp-overlay, .cdvp-sheet, .cdvp-spinner { animation: none; }
  .cdvp-card { transition: none; }
}
`;

const STYLE_ID = 'cdv-purchase-react-ui-styles';

/** Inject the stylesheet once (no-op when already injected or outside a browser). */
export function injectStyles(): void {
  if (typeof document === 'undefined' || document.getElementById(STYLE_ID)) return;
  const el = document.createElement('style');
  el.id = STYLE_ID;
  el.textContent = styles;
  document.head.appendChild(el);
}
