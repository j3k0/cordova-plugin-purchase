# Class: Store

[CdvPurchase](../modules/CdvPurchase.md).Store

Entry class of the plugin.

## Table of contents

### Constructors

- [constructor](CdvPurchase.Store.md#constructor)

### Properties

- [applicationUsername](CdvPurchase.Store.md#applicationusername)
- [log](CdvPurchase.Store.md#log)
- [minTimeBetweenUpdates](CdvPurchase.Store.md#mintimebetweenupdates)
- [obfuscator](CdvPurchase.Store.md#obfuscator)
- [validator](CdvPurchase.Store.md#validator)
- [validator\_privacy\_policy](CdvPurchase.Store.md#validator_privacy_policy)
- [verbosity](CdvPurchase.Store.md#verbosity)
- [version](CdvPurchase.Store.md#version)

### Accessors

- [isReady](CdvPurchase.Store.md#isready)
- [localReceipts](CdvPurchase.Store.md#localreceipts)
- [localTransactions](CdvPurchase.Store.md#localtransactions)
- [products](CdvPurchase.Store.md#products)
- [verifiedPurchases](CdvPurchase.Store.md#verifiedpurchases)
- [verifiedReceipts](CdvPurchase.Store.md#verifiedreceipts)

### Methods

- [checkSupport](CdvPurchase.Store.md#checksupport)
- [defaultPlatform](CdvPurchase.Store.md#defaultplatform)
- [error](CdvPurchase.Store.md#error)
- [findInLocalReceipts](CdvPurchase.Store.md#findinlocalreceipts)
- [findInVerifiedReceipts](CdvPurchase.Store.md#findinverifiedreceipts)
- [get](CdvPurchase.Store.md#get)
- [getAdapter](CdvPurchase.Store.md#getadapter)
- [getApplicationUsername](CdvPurchase.Store.md#getapplicationusername)
- [getStorefront](CdvPurchase.Store.md#getstorefront)
- [initialize](CdvPurchase.Store.md#initialize)
- [manageBilling](CdvPurchase.Store.md#managebilling)
- [manageSubscriptions](CdvPurchase.Store.md#managesubscriptions)
- [monitor](CdvPurchase.Store.md#monitor)
- [off](CdvPurchase.Store.md#off)
- [order](CdvPurchase.Store.md#order)
- [owned](CdvPurchase.Store.md#owned)
- [ready](CdvPurchase.Store.md#ready)
- [redeemCode](CdvPurchase.Store.md#redeemcode)
- [refresh](CdvPurchase.Store.md#refresh)
- [register](CdvPurchase.Store.md#register)
- [requestPayment](CdvPurchase.Store.md#requestpayment)
- [restorePurchases](CdvPurchase.Store.md#restorepurchases)
- [update](CdvPurchase.Store.md#update)
- [when](CdvPurchase.Store.md#when)

## Constructors

### constructor

• **new Store**(): [`Store`](CdvPurchase.Store.md)

#### Returns

[`Store`](CdvPurchase.Store.md)

## Properties

### applicationUsername

• `Optional` **applicationUsername**: `string` \| () => `undefined` \| `string`

Return the identifier of the user for your application.

This value is obfuscated according to [Store.obfuscator](CdvPurchase.Store.md#obfuscator) before being
sent to the native platform API. The default obfuscator (`'legacy'`) hashes
or formats the value so the original username is never transmitted in cleartext.

For Apple's App Store, the obfuscated value is used as `appAccountToken`
(which must be a valid UUID when using StoreKit 2).

You can also pass it per-transaction via `additionalData.applicationUsername`
in `store.order()` or `store.requestPayment()`, which takes priority.

___

### log

• **log**: [`Logger`](CdvPurchase.Logger.md)

Logger

___

### minTimeBetweenUpdates

• **minTimeBetweenUpdates**: `number` = `600000`

Avoid invoking store.update() if the most recent call occurred within this specific number of milliseconds.

___

### obfuscator

• `Optional` **obfuscator**: [`Obfuscator`](../modules/CdvPurchase.md#obfuscator)

Obfuscation strategy for the application username.

Controls how `applicationUsername` is transformed before being sent
to each platform's native API. `'uuid'` is the recommended setting
for new integrations; the default `'legacy'` exists only for
backward compatibility with server-side modules that already
correlate against the raw 32-hex MD5 value.

**`Default`**

```ts
'legacy'
```

**`See`**

[Obfuscator](../modules/CdvPurchase.md#obfuscator)

___

### validator

• **validator**: `undefined` \| `string` \| [`Function`](../interfaces/CdvPurchase.Validator.Function.md) \| [`Target`](../interfaces/CdvPurchase.Validator.Target.md)

URL or implementation of the receipt validation service

**`Example`**

Define the validator as a string
```ts
CdvPurchase.store.validator = "https://validator.iaptic.com/v1/validate?appName=test"
```

**`Example`**

Define the validator as a function
```ts
CdvPurchase.store.validator = (receipt, callback) => {
  callback({
    ok: true,
    data: {
      // see CdvPurchase.Validator.Response.Payload for details
    }
  })
}
```

**`See`**

[CdvPurchase.Validator.Response.Payload](../modules/CdvPurchase.Validator.Response.md#payload)

___

### validator\_privacy\_policy

• **validator\_privacy\_policy**: `undefined` \| [`PrivacyPolicyItem`](../modules/CdvPurchase.md#privacypolicyitem) \| [`PrivacyPolicyItem`](../modules/CdvPurchase.md#privacypolicyitem)[]

When adding information to receipt validation requests, those can serve different functions:

 - handling support requests
 - fraud detection
 - analytics
 - tracking

Make sure the value your select is in line with your application's privacy policy and your users' tracking preference.

**`Example`**

```ts
CdvPurchase.store.validator_privacy_policy = [
  'fraud', 'support', 'analytics', 'tracking'
]
```

___

### verbosity

• **verbosity**: [`LogLevel`](../enums/CdvPurchase.LogLevel.md) = `LogLevel.ERROR`

Verbosity level used by the plugin logger

Set to:

 - LogLevel.QUIET or 0 to disable all logging (default)
 - LogLevel.ERROR or 1 to show only error messages
 - LogLevel.WARNING or 2 to show warnings and errors
 - LogLevel.INFO or 3 to also show information messages
 - LogLevel.DEBUG or 4 to enable internal debugging messages.

**`See`**

[LogLevel](../enums/CdvPurchase.LogLevel.md)

___

### version

• **version**: `string` = `PLUGIN_VERSION`

Version of the plugin currently installed.

## Accessors

### isReady

• `get` **isReady**(): `boolean`

true if the plugin is initialized and ready

#### Returns

`boolean`

___

### localReceipts

• `get` **localReceipts**(): [`Receipt`](CdvPurchase.Receipt.md)[]

List of all receipts present on the device.

#### Returns

[`Receipt`](CdvPurchase.Receipt.md)[]

___

### localTransactions

• `get` **localTransactions**(): [`Transaction`](CdvPurchase.Transaction.md)[]

List of all transaction from the local receipts.

#### Returns

[`Transaction`](CdvPurchase.Transaction.md)[]

___

### products

• `get` **products**(): [`Product`](CdvPurchase.Product.md)[]

List of all active products.

Products are active if their details have been successfully loaded from the store.

#### Returns

[`Product`](CdvPurchase.Product.md)[]

___

### verifiedPurchases

• `get` **verifiedPurchases**(): [`VerifiedPurchase`](../interfaces/CdvPurchase.VerifiedPurchase.md)[]

List of all purchases from the verified receipts.

#### Returns

[`VerifiedPurchase`](../interfaces/CdvPurchase.VerifiedPurchase.md)[]

___

### verifiedReceipts

• `get` **verifiedReceipts**(): [`VerifiedReceipt`](CdvPurchase.VerifiedReceipt.md)[]

List of receipts verified with the receipt validation service.

Those receipt contains more information and are generally more up-to-date than the local ones.

#### Returns

[`VerifiedReceipt`](CdvPurchase.VerifiedReceipt.md)[]

## Methods

### checkSupport

▸ **checkSupport**(`platform`, `functionality`): `boolean`

Returns true if a platform supports the requested functionality.

#### Parameters

| Name | Type |
| :------ | :------ |
| `platform` | [`Platform`](../enums/CdvPurchase.Platform.md) |
| `functionality` | [`PlatformFunctionality`](../modules/CdvPurchase.md#platformfunctionality) |

#### Returns

`boolean`

**`Example`**

```ts
store.checkSupport(Platform.APPLE_APPSTORE, 'requestPayment');
// => false
```

___

### defaultPlatform

▸ **defaultPlatform**(): [`Platform`](../enums/CdvPurchase.Platform.md)

The default payment platform to use depending on the OS.

- on iOS: `APPLE_APPSTORE`
- on Android: `GOOGLE_PLAY`

#### Returns

[`Platform`](../enums/CdvPurchase.Platform.md)

___

### error

▸ **error**(`error`): `void`

Register an error handler.

#### Parameters

| Name | Type | Description |
| :------ | :------ | :------ |
| `error` | [`Callback`](../modules/CdvPurchase.md#callback)\<[`IError`](../interfaces/CdvPurchase.IError.md)\> | An error callback that takes the error as an argument |

#### Returns

`void`

**`Example`**

```ts
store.error(function(error) {
  console.error('CdvPurchase ERROR: ' + error.message);
});
```

___

### findInLocalReceipts

▸ **findInLocalReceipts**(`product`): `undefined` \| [`Transaction`](CdvPurchase.Transaction.md)

Find the latest transaction for a given product, from those reported by the device.

#### Parameters

| Name | Type |
| :------ | :------ |
| `product` | [`Product`](CdvPurchase.Product.md) |

#### Returns

`undefined` \| [`Transaction`](CdvPurchase.Transaction.md)

___

### findInVerifiedReceipts

▸ **findInVerifiedReceipts**(`product`): `undefined` \| [`VerifiedPurchase`](../interfaces/CdvPurchase.VerifiedPurchase.md)

Find the last verified purchase for a given product, from those verified by the receipt validator.

#### Parameters

| Name | Type |
| :------ | :------ |
| `product` | [`Product`](CdvPurchase.Product.md) |

#### Returns

`undefined` \| [`VerifiedPurchase`](../interfaces/CdvPurchase.VerifiedPurchase.md)

___

### get

▸ **get**(`productId`, `platform?`): `undefined` \| [`Product`](CdvPurchase.Product.md)

Find a product from its id and platform

#### Parameters

| Name | Type | Description |
| :------ | :------ | :------ |
| `productId` | `string` | Product identifier on the platform. |
| `platform?` | [`Platform`](../enums/CdvPurchase.Platform.md) | The product the product exists in. Can be omitted if you're only using a single payment platform. |

#### Returns

`undefined` \| [`Product`](CdvPurchase.Product.md)

___

### getAdapter

▸ **getAdapter**(`platform`): `undefined` \| [`Adapter`](../interfaces/CdvPurchase.Adapter.md)

Retrieve a platform adapter.

The platform adapter has to have been initialized before.

#### Parameters

| Name | Type |
| :------ | :------ |
| `platform` | [`Platform`](../enums/CdvPurchase.Platform.md) |

#### Returns

`undefined` \| [`Adapter`](../interfaces/CdvPurchase.Adapter.md)

**`See`**

[initialize](CdvPurchase.Store.md#initialize)

___

### getApplicationUsername

▸ **getApplicationUsername**(): `undefined` \| `string`

Get the application username as a string by either calling or returning [Store.applicationUsername](CdvPurchase.Store.md#applicationusername)

#### Returns

`undefined` \| `string`

___

### getStorefront

▸ **getStorefront**(`platform?`): `undefined` \| [`Storefront`](../interfaces/CdvPurchase.Storefront.md)

Retrieve the billing country code from the platform's storefront.

Returns a `Storefront` object with the platform and its ISO 3166-1
alpha-2 country code (e.g., "US", "FR"). The country code may be
undefined if the underlying fetch has not yet completed or failed —
the platform is still reported. Returns `undefined` only when no
matching adapter is ready.

The cache is populated before the `storeReady` event fires (with a
best-effort timeout), and refreshed after orders and `restorePurchases()`.

#### Parameters

| Name | Type | Description |
| :------ | :------ | :------ |
| `platform?` | [`Platform`](../enums/CdvPurchase.Platform.md) | Optional platform. If omitted, returns the first cached non-empty storefront, or a `{ platform, countryCode: undefined }` object for the first ready adapter. |

#### Returns

`undefined` \| [`Storefront`](../interfaces/CdvPurchase.Storefront.md)

**`Example`**

```ts
const storefront = store.getStorefront();
if (storefront?.countryCode) {
    console.log(`Billing country: ${storefront.countryCode}`);
}
```

___

### initialize

▸ **initialize**(`platforms?`): `Promise`\<[`IError`](../interfaces/CdvPurchase.IError.md)[]\>

Call to initialize the in-app purchase plugin.

The plugin is initialized only once: later calls return the result of the first call
(waiting for it if it's still running), including its errors.

#### Parameters

| Name | Type | Description |
| :------ | :------ | :------ |
| `platforms` | ([`Platform`](../enums/CdvPurchase.Platform.md) \| [`PlatformWithOptions`](../modules/CdvPurchase.md#platformwithoptions))[] | List of payment platforms to initialize, default to Store.defaultPlatform(). |

#### Returns

`Promise`\<[`IError`](../interfaces/CdvPurchase.IError.md)[]\>

___

### manageBilling

▸ **manageBilling**(`platform?`): `Promise`\<`undefined` \| [`IError`](../interfaces/CdvPurchase.IError.md)\>

Opens the billing methods page on AppStore, Play, Microsoft, ...

From this page, the user can update their payment methods.

If platform is not specified, the first available platform will be used.

#### Parameters

| Name | Type |
| :------ | :------ |
| `platform?` | [`Platform`](../enums/CdvPurchase.Platform.md) |

#### Returns

`Promise`\<`undefined` \| [`IError`](../interfaces/CdvPurchase.IError.md)\>

**`Example`**

```ts
if (purchase.isBillingRetryPeriod)
    store.manageBilling(purchase.platform);
```

___

### manageSubscriptions

▸ **manageSubscriptions**(`platform?`): `Promise`\<`undefined` \| [`IError`](../interfaces/CdvPurchase.IError.md)\>

Open the subscription management interface for the selected platform.

If platform is not specified, the first available platform will be used.

#### Parameters

| Name | Type |
| :------ | :------ |
| `platform?` | [`Platform`](../enums/CdvPurchase.Platform.md) |

#### Returns

`Promise`\<`undefined` \| [`IError`](../interfaces/CdvPurchase.IError.md)\>

**`Example`**

```ts
const activeSubscription: Purchase = // ...
store.manageSubscriptions(activeSubscription.platform);
```

___

### monitor

▸ **monitor**(`transaction`, `onChange`, `callbackName`): [`TransactionMonitor`](../interfaces/CdvPurchase.TransactionMonitor.md)

Setup a function to be notified of changes to a transaction state.

#### Parameters

| Name | Type | Description |
| :------ | :------ | :------ |
| `transaction` | [`Transaction`](CdvPurchase.Transaction.md) | The transaction to monitor. |
| `onChange` | [`Callback`](../modules/CdvPurchase.md#callback)\<[`TransactionState`](../enums/CdvPurchase.TransactionState.md)\> | Function to be called when the transaction status changes. |
| `callbackName` | `string` | - |

#### Returns

[`TransactionMonitor`](../interfaces/CdvPurchase.TransactionMonitor.md)

A monitor which can be stopped with `monitor.stop()`

**`Example`**

```ts
const monitor = store.monitor(transaction, state => {
  console.log('new state: ' + state);
  if (state === TransactionState.FINISHED)
    monitor.stop();
});
```

___

### off

▸ **off**\<`T`\>(`callback`): `void`

Remove a callback from any listener it might have been added to.

#### Type parameters

| Name |
| :------ |
| `T` |

#### Parameters

| Name | Type |
| :------ | :------ |
| `callback` | [`Callback`](../modules/CdvPurchase.md#callback)\<`T`\> |

#### Returns

`void`

___

### order

▸ **order**(`offer`, `additionalData?`): `Promise`\<`undefined` \| [`IError`](../interfaces/CdvPurchase.IError.md)\>

Place an order for a given offer.

#### Parameters

| Name | Type |
| :------ | :------ |
| `offer` | [`Offer`](CdvPurchase.Offer.md) |
| `additionalData?` | [`AdditionalData`](../interfaces/CdvPurchase.AdditionalData.md) |

#### Returns

`Promise`\<`undefined` \| [`IError`](../interfaces/CdvPurchase.IError.md)\>

___

### owned

▸ **owned**(`product`): `boolean`

Return true if a product is owned

Important: The value will be false when the app starts and will only become
true after purchase receipts have been loaded and validated. Without receipt validation,
it might remain false depending on the platform, make sure to store the ownership status
of non-consumable products in some way.

#### Parameters

| Name | Type | Description |
| :------ | :------ | :------ |
| `product` | `string` \| \{ `id`: `string` ; `platform?`: [`Platform`](../enums/CdvPurchase.Platform.md)  } | The product object or identifier of the product. |

#### Returns

`boolean`

___

### ready

▸ **ready**(`cb`): `void`

Register a callback to be called when the plugin is ready.

This happens when all the platforms are initialized and their products loaded.

#### Parameters

| Name | Type |
| :------ | :------ |
| `cb` | [`Callback`](../modules/CdvPurchase.md#callback)\<`void`\> |

#### Returns

`void`

___

### redeemCode

▸ **redeemCode**(`options?`): `Promise`\<`undefined` \| [`IError`](../interfaces/CdvPurchase.IError.md)\>

Open the offer code redemption sheet (Apple App Store).

Presents Apple's offer code redemption sheet. On success, the resulting
transaction is delivered through the usual `approved` event — exactly as
for `order()` — while the returned promise resolves to `undefined`.
On failure (including user cancellation on iOS 27+) the promise resolves
to an `IError` and the store's error handler is notified.

Cancel and error reporting requires iOS 27 or later; on earlier versions
the sheet opens fire-and-forget, with no cancel or error reporting, and
the promise resolves when the sheet is dismissed.

#### Parameters

| Name | Type | Description |
| :------ | :------ | :------ |
| `options?` | `string`[] | Redeem options (Apple `RedeemOption` values — none are defined as of the iOS 27 SDK; reserved for future use). Default: empty. |

#### Returns

`Promise`\<`undefined` \| [`IError`](../interfaces/CdvPurchase.IError.md)\>

**`Example`**

```ts
const error = await store.redeemCode();
if (error) console.log('Redemption failed: ' + error.message);
```

___

### refresh

▸ **refresh**(): `void`

#### Returns

`void`

**`Deprecated`**

- use store.initialize(), store.update() or store.restorePurchases()

___

### register

▸ **register**(`product`): `void`

Register a product.

#### Parameters

| Name | Type |
| :------ | :------ |
| `product` | [`IRegisterProduct`](../interfaces/CdvPurchase.IRegisterProduct.md) \| [`IRegisterTestProduct`](../modules/CdvPurchase.Test.md#iregistertestproduct) \| ([`IRegisterProduct`](../interfaces/CdvPurchase.IRegisterProduct.md) \| [`IRegisterTestProduct`](../modules/CdvPurchase.Test.md#iregistertestproduct))[] |

#### Returns

`void`

**`Example`**

```ts
store.register([{
      id: 'subscription1',
      type: ProductType.PAID_SUBSCRIPTION,
      platform: Platform.APPLE_APPSTORE,
  }, {
      id: 'subscription1',
      type: ProductType.PAID_SUBSCRIPTION,
      platform: Platform.GOOGLE_PLAY,
  }, {
      id: 'consumable1',
      type: ProductType.CONSUMABLE,
      platform: Platform.BRAINTREE,
  }]);

// Can also be used in development to register test products
store.register([{
  id: 'my-custom-product',
  type: CdvPurchase.ProductType.CONSUMABLE,
  platform: CdvPurchase.Platform.TEST,
  title: '...',
  description: 'A custom test consumable product',
  pricing: {
    price: '$2.99',
    currency: 'USD',
    priceMicros: 2990000
  }
}]);
```

___

### requestPayment

▸ **requestPayment**(`paymentRequest`, `additionalData?`): [`PaymentRequestPromise`](CdvPurchase.PaymentRequestPromise.md)

Request a payment.

A payment is a custom amount to charge the user. Make sure the selected payment platform
supports Payment Requests.

#### Parameters

| Name | Type | Description |
| :------ | :------ | :------ |
| `paymentRequest` | [`PaymentRequest`](../interfaces/CdvPurchase.PaymentRequest.md) | Parameters of the payment request |
| `additionalData?` | [`AdditionalData`](../interfaces/CdvPurchase.AdditionalData.md) | Additional parameters |

#### Returns

[`PaymentRequestPromise`](CdvPurchase.PaymentRequestPromise.md)

___

### restorePurchases

▸ **restorePurchases**(): `Promise`\<`undefined` \| [`IError`](../interfaces/CdvPurchase.IError.md)\>

Replay the users transactions.

This method exists to cover an Apple AppStore requirement.

#### Returns

`Promise`\<`undefined` \| [`IError`](../interfaces/CdvPurchase.IError.md)\>

___

### update

▸ **update**(): `Promise`\<`void`\>

Call to refresh the price of products and status of purchases.

#### Returns

`Promise`\<`void`\>

___

### when

▸ **when**(): [`When`](../interfaces/CdvPurchase.When.md)

Register event callbacks.

Events overview:
- `productUpdated`: Called when product metadata is loaded from the store
- `receiptUpdated`: Called when local receipt information changes (ownership status change, for example)
- `verified`: Called after successful receipt validation (requires a receipt validator)

#### Returns

[`When`](../interfaces/CdvPurchase.When.md)

**`Example`**

```ts
// Monitor ownership with receipt validation
store.when()
     .approved(transaction => transaction.verify())
     .verified(receipt => {
         if (store.owned("my-product")) {
             // Product is owned and verified
         }
     });
```

**`Example`**

```ts
// Monitor ownership without receipt validation
store.when().receiptUpdated(receipt => {
  if (store.owned("my-product")) {
    // Product is owned according to local data
  }
});
```
