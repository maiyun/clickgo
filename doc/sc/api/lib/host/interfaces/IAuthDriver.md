[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/host](../index.md) / IAuthDriver

# Interface: IAuthDriver

Defined in: [lib/host/types.ts:242](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L242)

宿主统一身份驱动（如 WebOS 接管平台通行证）

## Properties

### provider

> **provider**: `string`

Defined in: [lib/host/types.ts:244](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L244)

身份体系标识

## Methods

### getSession()

> **getSession**(`ctx`): `Promise`\<[`IAuthSession`](IAuthSession.md) \| `null`\>

Defined in: [lib/host/types.ts:245](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L245)

#### Parameters

##### ctx

[`IHostContext`](IHostContext.md)

#### Returns

`Promise`\<[`IAuthSession`](IAuthSession.md) \| `null`\>

***

### requestAuth()

> **requestAuth**(`ctx`, `options?`): `Promise`\<[`IAuthGrant`](IAuthGrant.md) \| `null`\>

Defined in: [lib/host/types.ts:246](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L246)

#### Parameters

##### ctx

[`IHostContext`](IHostContext.md)

##### options?

[`IAuthRequestOptions`](IAuthRequestOptions.md)

#### Returns

`Promise`\<[`IAuthGrant`](IAuthGrant.md) \| `null`\>
