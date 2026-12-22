[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/host](../index.md) / ISecretDriver

# Interface: ISecretDriver

Defined in: [lib/host/types.ts:80](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L80)

加密密钥存储驱动

## Methods

### get()

> **get**(`ctx`, `key`): `Promise`\<`string` \| `false` \| `null`\>

Defined in: [lib/host/types.ts:82](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L82)

#### Parameters

##### ctx

[`IHostContext`](IHostContext.md)

##### key

`string`

#### Returns

`Promise`\<`string` \| `false` \| `null`\>

***

### isAvailable()

> **isAvailable**(`ctx`): `Promise`\<`boolean`\>

Defined in: [lib/host/types.ts:81](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L81)

#### Parameters

##### ctx

[`IHostContext`](IHostContext.md)

#### Returns

`Promise`\<`boolean`\>

***

### remove()

> **remove**(`ctx`, `key`): `Promise`\<`boolean`\>

Defined in: [lib/host/types.ts:84](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L84)

#### Parameters

##### ctx

[`IHostContext`](IHostContext.md)

##### key

`string`

#### Returns

`Promise`\<`boolean`\>

***

### set()

> **set**(`ctx`, `key`, `value`): `Promise`\<`boolean`\>

Defined in: [lib/host/types.ts:83](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L83)

#### Parameters

##### ctx

[`IHostContext`](IHostContext.md)

##### key

`string`

##### value

`string`

#### Returns

`Promise`\<`boolean`\>
