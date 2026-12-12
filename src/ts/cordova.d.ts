declare interface Window {

    cordova: {
        /** Possible values: ios, android, etc. */
        platformId?: string;
        plugin: { http?: any; }
        exec: (listener: ((msg?: any) => void) | undefined | null, errorCallback: ((err: string) => void) | undefined | null, context: string, fnName: string, args: any[]) => void;
        /** Cordova's module loader. `require('cordova/plugin_list').metadata` maps installed plugin ids to their versions. */
        require?: (moduleId: string) => any;
    }
    // store: CdvPurchase.Store; // cordova-plugin-purchase
    // Iaptic: CdvPurchase;
    CdvPurchase: CdvPurchase;

    CdvPurchaseCapacitor?: {
        installed?: boolean;
        version?: string;
    }

    Capacitor?: {
        getPlatform(): 'ios' | 'android' | 'web';
        Plugins?: { [key: string]: any };
    }
}
