import { answerPurchasePrompt, testConfig, waitFor } from './helpers';
import { createRoot, type Root } from 'react-dom/client';
import { PurchaseUIController } from '../src/core';
import { SubscriptionView } from '../src/components/SubscriptionView';
import { ActiveSubscription } from '../src/components/ActiveSubscription';

/** Render the paywall and buy through the DOM, against the real store (test platform). */
describe('SubscriptionView', () => {
  const ui = new PurchaseUIController();
  const onPurchaseComplete = jest.fn();
  let container: HTMLDivElement;
  let root: Root;

  const $ = (selector: string) => container.querySelector<HTMLElement>(selector);
  const $$ = (selector: string) => [...container.querySelectorAll<HTMLElement>(selector)];
  const click = async (el: HTMLElement | null) => { el!.click(); };

  beforeAll(async () => {
    (globalThis as any).IS_REACT_ACT_ENVIRONMENT = false; // store updates arrive asynchronously; we poll the DOM
    await ui.initialize({ ...testConfig(), labels: { subscribe: 'Start now' } });
    await waitFor(() => ui.getSnapshot().ready);
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
    root.render(<>
      <ActiveSubscription controller={ui} />
      <SubscriptionView controller={ui} termsUrl="https://example.com/terms" onPurchaseComplete={onPurchaseComplete} theme={{ primaryColor: '#ff7a00' }} />
    </>);
  });

  afterAll(() => {
    root.unmount();
    ui.destroy();
  });

  test('renders nothing until presented, injects the stylesheet', async () => {
    await waitFor(() => $('.cdvp-active'));
    expect($('.cdvp-overlay')).toBeNull();
    expect($('.cdvp-active')!.textContent).toContain('No active subscription');
    expect(document.getElementById('cdv-purchase-react-ui-styles')).not.toBeNull();
  });

  test('shows the products, the first one not owned selected', async () => {
    ui.presentSubscriptionView();
    await waitFor(() => $('.cdvp-overlay'));
    expect($('.cdvp-overlay')!.style.getPropertyValue('--cdvp-primary')).toBe('#ff7a00');
    expect($$('.cdvp-card-title').map(e => e.textContent)).toEqual(['Basic', 'Premium', 'Pro']);
    expect($('.cdvp-card.is-selected .cdvp-card-title')!.textContent).toBe('Basic');
    expect($('.cdvp-intro')!.textContent).toBe('1 week free, then');
    expect($('.cdvp-cta')!.textContent).toBe('Start now'); // custom label
    expect(($('.cdvp-footer-links a') as HTMLAnchorElement).href).toBe('https://example.com/terms');
  });

  test('selecting a product updates the feature list', async () => {
    const features = () => $$('.cdvp-feature').map(f => (f.classList.contains('is-excluded') ? '-' : '+') + f.querySelector('.cdvp-feature-label')!.textContent);
    expect(features()).toEqual(['+Basic Access', '-Premium Access', '-pro']);
    await click($$('.cdvp-card')[1]);
    await waitFor(() => $('.cdvp-card.is-selected .cdvp-card-title')?.textContent === 'Premium');
    expect(features()).toEqual(['+Basic Access', '+Premium Access', '-pro']);
  });

  test('buying shows progress, then closes the view and calls onPurchaseComplete', async () => {
    answerPurchasePrompt('Y');
    await click($('.cdvp-cta'));
    await waitFor(() => $('.cdvp-cta')?.textContent?.includes('Processing'));
    expect(($('.cdvp-cta') as HTMLButtonElement).disabled).toBe(true);
    await waitFor(() => onPurchaseComplete.mock.calls.length === 1);
    await waitFor(() => !$('.cdvp-overlay'));
    expect(onPurchaseComplete.mock.calls[0][0].id).toBe('premium_monthly');
  });

  test('the status card shows the active subscription', async () => {
    await waitFor(() => $('.cdvp-active-title'));
    expect($('.cdvp-active-title')!.textContent).toBe('Premium');
    expect($('.cdvp-active-meta')!.textContent).toMatch(/^Renews on .+ · \$6\.99\/month$/);
    expect($$('.cdvp-active .cdvp-chip').map(e => e.textContent)).toEqual(['Basic Access', 'Premium Access']);
  });

  test('reopening shows the current subscription, then the plans with a badge', async () => {
    ui.presentSubscriptionView();
    await waitFor(() => $('.cdvp-overlay .cdvp-active'));
    expect($('.cdvp-title')!.textContent).toBe('Your subscription');
    await click($('.cdvp-overlay .cdvp-cta')); // "Change plan"
    await waitFor(() => $('.cdvp-carousel'));
    expect($('.cdvp-badge')!.closest('.cdvp-card')!.querySelector('.cdvp-card-title')!.textContent).toBe('Premium');
    expect($('.cdvp-card.is-selected .cdvp-card-title')!.textContent).toBe('Basic'); // first not owned
    expect($('.cdvp-footer-links .cdvp-link')).toBeNull(); // no "restore" when subscribed
  });

  test('Escape closes the view', async () => {
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    await waitFor(() => !$('.cdvp-overlay'));
    expect(ui.getSnapshot().visible).toBe(false);
  });

  test('mounted components follow destroy() and a new initialize()', async () => {
    ui.destroy(); // e.g. logout
    await waitFor(() => $('.cdvp-active.is-none'));
    expect($('.cdvp-active')!.textContent).toContain('Loading');
    await ui.initialize(testConfig());
    await waitFor(() => $('.cdvp-active-title'));
    expect($('.cdvp-active-title')!.textContent).toBe('Premium');
  });
});
