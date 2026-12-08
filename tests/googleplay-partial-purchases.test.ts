import '../www/store';

// GitHub #1764: when only one of the INAPP / SUBS purchase queries fails, the
// native side still delivers the other type's purchases, and lists the failed
// type in `failedProductTypes`. Purchases of that type are unknown, not removed.
//
// GitHub #1763: when the billing service can't reconnect, the native call now
// fails instead of never answering. These tests cover the JS side of that answer.

describe('GooglePlay partial purchase inventory', () => {
    const { GooglePlay, Platform, ProductType, ErrorCode } = CdvPurchase;
    let adapter: CdvPurchase.GooglePlay.Adapter;
    let errors: CdvPurchase.IError[];

    function purchase(id: string) {
        return {
            productId: id,
            productIds: [id],
            purchaseToken: id + '-token',
            orderId: id + '-order',
            purchaseTime: Date.now() - 1000,
            getPurchaseState: GooglePlay.Bridge.PurchaseState.PURCHASED,
            acknowledged: true,
            autoRenewing: true,
            quantity: 1,
        } as CdvPurchase.GooglePlay.Bridge.Purchase;
    }

    function owns(id: string) {
        return CdvPurchase.Internal.LocalReceipts.isOwned(adapter.receipts, { id, platform: Platform.GOOGLE_PLAY });
    }

    beforeEach(() => {
        jest.useFakeTimers();
        GooglePlay.Adapter._instance = undefined;
        errors = [];
        const registeredProducts = new CdvPurchase.Internal.RegisteredProducts();
        adapter = new GooglePlay.Adapter({
            log: new CdvPurchase.Logger({ verbosity: CdvPurchase.LogLevel.QUIET }),
            apiDecorators: {},
            listener: { receiptsUpdated: jest.fn(), receiptsReady: jest.fn() },
            error: (err: CdvPurchase.IError) => errors.push(err),
            registeredProducts,
        } as unknown as CdvPurchase.Internal.AdapterContext);
        adapter.products.push({ id: 'premium', type: ProductType.PAID_SUBSCRIPTION } as CdvPurchase.GooglePlay.GProduct);
        adapter.products.push({ id: 'unlock', type: ProductType.NON_CONSUMABLE } as CdvPurchase.GooglePlay.GProduct);
        adapter.products.push({ id: 'theme', type: ProductType.NON_CONSUMABLE } as CdvPurchase.GooglePlay.GProduct);
    });

    afterEach(() => {
        GooglePlay.Adapter._instance = undefined;
        jest.clearAllTimers();
        jest.useRealTimers();
    });

    it('INAPP query failed: keeps one-time purchases, refreshes subscriptions, reports the failure', () => {
        adapter.onSetPurchases([purchase('premium'), purchase('unlock')]);

        adapter.onSetPurchases([purchase('premium')], ['inapp'], 'INAPP: ERROR: Internal error. ');

        expect(owns('premium')).toBe(true);
        expect(owns('unlock')).toBe(true);
        expect(errors).toHaveLength(1);
        expect(errors[0].code).toBe(ErrorCode.LOAD_RECEIPTS);
        expect(errors[0].platform).toBe(Platform.GOOGLE_PLAY);
        expect(errors[0].message).toContain('inapp');
        expect(errors[0].message).toContain('INAPP: ERROR: Internal error.');
    });

    it('SUBS query failed: keeps subscriptions, refreshes one-time purchases, reports the failure', () => {
        adapter.onSetPurchases([purchase('premium'), purchase('unlock')]);

        adapter.onSetPurchases([purchase('unlock')], ['subs']);

        expect(owns('premium')).toBe(true);
        expect(owns('unlock')).toBe(true);
        expect(errors.map(e => e.code)).toEqual([ErrorCode.LOAD_RECEIPTS]);
        expect(errors[0].message).toContain('subs');
    });

    it('still removes a missing purchase of the type that was loaded', () => {
        adapter.onSetPurchases([purchase('premium'), purchase('unlock'), purchase('theme')]);

        adapter.onSetPurchases([purchase('unlock')], ['subs']);

        expect(owns('premium')).toBe(true);
        expect(owns('unlock')).toBe(true);
        expect(owns('theme')).toBe(false);
    });

    it('keeps a purchase of unknown type after a partial query', () => {
        adapter.onSetPurchases([purchase('premium'), purchase('mystery')]);
        const mystery = adapter.receipts.find(r => r.purchaseToken === 'mystery-token')!;
        const removed = jest.spyOn(mystery, 'removed');

        adapter.onSetPurchases([purchase('premium')], ['inapp']);

        expect(removed).not.toHaveBeenCalled();
    });

    it('complete query: removes missing purchases and reports nothing', () => {
        adapter.onSetPurchases([purchase('premium'), purchase('unlock')]);

        adapter.onSetPurchases([purchase('premium')]);

        expect(owns('unlock')).toBe(false);
        expect(errors).toHaveLength(0);
    });
});

describe('GooglePlay bridges forward the failed product types', () => {
    afterEach(() => {
        delete (window as any).Capacitor;
        delete (window as any).cordova;
    });

    test('Cordova bridge', () => {
        (window as any).cordova = { exec: jest.fn() };
        const onSetPurchases = jest.fn();
        const bridge = new CdvPurchase.GooglePlay.Bridge.Bridge();
        bridge.init(() => {}, () => {}, { onSetPurchases, showLog: false });

        bridge.listener({ type: 'setPurchases', data: { purchases: [], failedProductTypes: ['subs'], failureMessage: 'SUBS: ERROR' } });
        bridge.listener({ type: 'setPurchases', data: { purchases: [] } });

        expect(onSetPurchases).toHaveBeenNthCalledWith(1, [], ['subs'], 'SUBS: ERROR');
        expect(onSetPurchases).toHaveBeenNthCalledWith(2, [], undefined, undefined);
    });

    test('Capacitor bridge', async () => {
        const listeners: { [event: string]: (data: any) => void } = {};
        (window as any).Capacitor = {
            Plugins: {
                PurchasePlugin: {
                    addListener: (event: string, cb: (data: any) => void) => { listeners[event] = cb; },
                    init: () => Promise.resolve(),
                },
            },
        };
        const onSetPurchases = jest.fn();
        const bridge = new CdvPurchase.GooglePlay.Bridge.CapacitorBridge();
        await new Promise<void>((resolve, reject) => bridge.init(resolve, reject, { onSetPurchases, showLog: false }));

        listeners['setPurchases']({ purchases: [], failedProductTypes: ['inapp'], failureMessage: 'INAPP: ERROR' });

        expect(onSetPurchases).toHaveBeenCalledWith([], ['inapp'], 'INAPP: ERROR');
    });
});

describe('GooglePlay: billing service unreachable (#1763)', () => {
    const { GooglePlay, ErrorCode } = CdvPurchase;

    afterEach(() => {
        GooglePlay.Adapter._instance = undefined;
        delete (window as any).Capacitor;
        delete (window as any).cordova;
    });

    function makeAdapter() {
        GooglePlay.Adapter._instance = undefined;
        return new GooglePlay.Adapter({
            log: new CdvPurchase.Logger({ verbosity: CdvPurchase.LogLevel.QUIET }),
            apiDecorators: {},
            listener: { receiptsUpdated: jest.fn(), receiptsReady: jest.fn() },
            error: jest.fn(),
            registeredProducts: new CdvPurchase.Internal.RegisteredProducts(),
        } as unknown as CdvPurchase.Internal.AdapterContext);
    }

    test('Cordova: restorePurchases resolves with the native error', async () => {
        // Native side: callError(ERR_LOAD, ...) from the reconnect failure path.
        (window as any).cordova = {
            exec: (_success: Function, fail: Function, _service: string, action: string) => {
                if (action === 'getPurchases') fail(`${ErrorCode.LOAD}|Failed to query purchases. SERVICE_DISCONNECTED: Service disconnected`);
            },
        };
        const adapter = makeAdapter();
        adapter.bridge = new GooglePlay.Bridge.Bridge();

        const err = await adapter.restorePurchases();

        expect(err?.code).toBe(ErrorCode.LOAD);
        expect(err?.message).toContain('SERVICE_DISCONNECTED');
    });

    test('Capacitor: restorePurchases resolves with the native rejection', async () => {
        (window as any).Capacitor = {
            Plugins: {
                PurchasePlugin: {
                    getPurchases: () => Promise.reject({ message: 'Failed to query purchases. SERVICE_DISCONNECTED: Service disconnected' }),
                },
            },
        };
        const adapter = makeAdapter();
        adapter.bridge = new GooglePlay.Bridge.CapacitorBridge();

        const err = await adapter.restorePurchases();

        expect(err?.message).toContain('SERVICE_DISCONNECTED');
    });
});
