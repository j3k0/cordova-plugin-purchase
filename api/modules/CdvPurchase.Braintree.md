# Namespace: Braintree

[CdvPurchase](CdvPurchase.md).Braintree

## Table of contents

### Namespaces

- [AndroidBridge](CdvPurchase.Braintree.AndroidBridge.md)
- [DropIn](CdvPurchase.Braintree.DropIn.md)
- [GooglePay](CdvPurchase.Braintree.GooglePay.md)
- [IosBridge](CdvPurchase.Braintree.IosBridge.md)
- [ThreeDSecure](CdvPurchase.Braintree.ThreeDSecure.md)

### Classes

- [Adapter](../classes/CdvPurchase.Braintree.Adapter.md)
- [BraintreeReceipt](../classes/CdvPurchase.Braintree.BraintreeReceipt.md)

### Interfaces

- [AdapterOptions](../interfaces/CdvPurchase.Braintree.AdapterOptions.md)
- [AdditionalData](../interfaces/CdvPurchase.Braintree.AdditionalData.md)
- [TransactionObject](../interfaces/CdvPurchase.Braintree.TransactionObject.md)

### Type Aliases

- [ClientTokenProvider](CdvPurchase.Braintree.md#clienttokenprovider)
- [Commercial](CdvPurchase.Braintree.md#commercial)
- [CustomerLocation](CdvPurchase.Braintree.md#customerlocation)
- [Debit](CdvPurchase.Braintree.md#debit)
- [DurbinRegulated](CdvPurchase.Braintree.md#durbinregulated)
- [HealthCare](CdvPurchase.Braintree.md#healthcare)
- [Payroll](CdvPurchase.Braintree.md#payroll)
- [Prepaid](CdvPurchase.Braintree.md#prepaid)

### Variables

- [customerId](CdvPurchase.Braintree.md#customerid)

### Functions

- [braintreeError](CdvPurchase.Braintree.md#braintreeerror)
- [getCustomerId](CdvPurchase.Braintree.md#getcustomerid)

## Type Aliases

### ClientTokenProvider

Ƭ **ClientTokenProvider**: (`callback`: [`Callback`](CdvPurchase.md#callback)\<`string` \| [`IError`](../interfaces/CdvPurchase.IError.md)\>) => `void`

#### Type declaration

▸ (`callback`): `void`

##### Parameters

| Name | Type |
| :------ | :------ |
| `callback` | [`Callback`](CdvPurchase.md#callback)\<`string` \| [`IError`](../interfaces/CdvPurchase.IError.md)\> |

##### Returns

`void`

___

### Commercial

Ƭ **Commercial**: ``"Yes"`` \| ``"No"`` \| ``"Unknown"``

___

### CustomerLocation

Ƭ **CustomerLocation**: ``"US"`` \| ``"International"``

___

### Debit

Ƭ **Debit**: ``"Yes"`` \| ``"No"`` \| ``"Unknown"``

___

### DurbinRegulated

Ƭ **DurbinRegulated**: ``"Yes"`` \| ``"No"`` \| ``"Unknown"``

___

### HealthCare

Ƭ **HealthCare**: ``"Yes"`` \| ``"No"`` \| ``"Unknown"``

___

### Payroll

Ƭ **Payroll**: ``"Yes"`` \| ``"No"`` \| ``"Unknown"``

___

### Prepaid

Ƭ **Prepaid**: ``"Yes"`` \| ``"No"`` \| ``"Unknown"``

## Variables

### customerId

• **customerId**: `string` \| `undefined`

The Braintree customer identifier. Set it to allow reusing of payment methods.

The plugin also fills it in when a receipt validation response contains a customer ID.
Such captured values are tied to the `applicationUsername` that was active at the time:
they are not sent for another user (see [getCustomerId](CdvPurchase.Braintree.md#getcustomerid)).

A value you set yourself is sent as-is, whatever the current `applicationUsername`.
If you set it, reset it when the user changes (e.g. on logout).

**Compatibility note (November 2026):** iaptic honors `customerId` only when the client
token is requested with your app's **Secret Key** — that is, by your own backend using a
custom [ClientTokenProvider](CdvPurchase.Braintree.md#clienttokenprovider). Requests authenticated with the Public Key (including
the default validator flow and `iaptic.braintreeClientTokenProvider`) get a client token
without a customer, so the payment form shows no saved payment methods. If your app offers
saved Braintree payment methods, request the client token from your backend with the Secret
Key and hand it to the plugin through your own `clientTokenProvider`.

## Functions

### braintreeError

▸ **braintreeError**(`code`, `message`): [`IError`](../interfaces/CdvPurchase.IError.md)

#### Parameters

| Name | Type |
| :------ | :------ |
| `code` | [`ErrorCode`](../enums/CdvPurchase.ErrorCode.md) |
| `message` | `string` |

#### Returns

[`IError`](../interfaces/CdvPurchase.IError.md)

___

### getCustomerId

▸ **getCustomerId**(`applicationUsername`): `string` \| `undefined`

Get the customer ID to use for a given application username.

- If the app has set [customerId](CdvPurchase.Braintree.md#customerid) itself, that value is returned.
- Otherwise, returns the customer ID captured for this application username, if any.

#### Parameters

| Name | Type |
| :------ | :------ |
| `applicationUsername` | `undefined` \| `string` |

#### Returns

`string` \| `undefined`
