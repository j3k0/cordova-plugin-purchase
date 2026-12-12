# Class: Iaptic

[CdvPurchase](../modules/CdvPurchase.md).Iaptic

Integrate with https://www.iaptic.com/

**`Example`**

```ts
const iaptic = new CdvPurchase.Iaptic({
  url: 'https://validator.iaptic.com',
  appName: 'test',
  apiKey: 'xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx',
});
store.validator = iaptic.validator;
```

## Table of contents

### Constructors

- [constructor](CdvPurchase.Iaptic.md#constructor)

### Properties

- [config](CdvPurchase.Iaptic.md#config)
- [log](CdvPurchase.Iaptic.md#log)

### Accessors

- [appStoreDiscountEligibilityDeterminer](CdvPurchase.Iaptic.md#appstorediscounteligibilitydeterminer)
- [braintreeClientTokenProvider](CdvPurchase.Iaptic.md#braintreeclienttokenprovider)
- [validator](CdvPurchase.Iaptic.md#validator)

## Constructors

### constructor

• **new Iaptic**(`config`, `store?`): [`Iaptic`](CdvPurchase.Iaptic.md)

#### Parameters

| Name | Type |
| :------ | :------ |
| `config` | [`IapticConfig`](../interfaces/CdvPurchase.IapticConfig.md) |
| `store?` | [`Store`](CdvPurchase.Store.md) |

#### Returns

[`Iaptic`](CdvPurchase.Iaptic.md)

## Properties

### config

• **config**: [`IapticConfig`](../interfaces/CdvPurchase.IapticConfig.md)

___

### log

• **log**: [`Logger`](CdvPurchase.Logger.md)

## Accessors

### appStoreDiscountEligibilityDeterminer

• `get` **appStoreDiscountEligibilityDeterminer**(): [`DiscountEligibilityDeterminer`](../modules/CdvPurchase.AppleAppStore.md#discounteligibilitydeterminer)

Determine the eligibility of discounts based on the content of the application receipt.

The secret sauce used here is to wait for validation of the application receipt.
The receipt validator will return the necessary data to determine eligibility.

Receipt validation is expected to happen after loading product information, so the implementation here is to
wait for a validation response.

#### Returns

[`DiscountEligibilityDeterminer`](../modules/CdvPurchase.AppleAppStore.md#discounteligibilitydeterminer)

___

### braintreeClientTokenProvider

• `get` **braintreeClientTokenProvider**(): [`ClientTokenProvider`](../modules/CdvPurchase.Braintree.md#clienttokenprovider)

Provides a client token generated on iaptic's servers

Can be passed to the Braintree Adapter at initialization.

This provider authenticates with your app's **Public Key**, so the iaptic server does not
attach a Braintree customer to the token it returns (since November 2026): the payment
form shows no saved payment methods. `customerId` in the request is ignored with a
Public Key — it is honored only with the Secret Key. To reuse saved payment methods,
provide your own `clientTokenProvider` that requests the client token from your backend
(authenticated with the Secret Key) instead of this one.

#### Returns

[`ClientTokenProvider`](../modules/CdvPurchase.Braintree.md#clienttokenprovider)

**`Example`**

```ts
store.initialize([
  {
    platform: Platform.BRAINTREE,
    options: {
      clientTokenProvider: iaptic.braintreeClientTokenProvider
    }
  }
]);
```

___

### validator

• `get` **validator**(): `string`

Validator URL

#### Returns

`string`
