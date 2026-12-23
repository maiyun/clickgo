[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/host](../index.md) / ISecretDriver

# Interface: ISecretDriver

Defined in: [lib/host/types.ts:86](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L86)

加密密钥存储驱动

## Methods

### get()

> **get**(`ctx`, `key`): `Promise`\<`string` \| `false` \| `null`\>

Defined in: [lib/host/types.ts:88](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L88)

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

Defined in: [lib/host/types.ts:87](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L87)

#### Parameters

##### ctx

[`IHostContext`](IHostContext.md)

#### Returns

`Promise`\<`boolean`\>

***

### remove()

> **remove**(`ctx`, `key`): `Promise`\<`boolean`\>

Defined in: [lib/host/types.ts:90](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L90)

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

Defined in: [lib/host/types.ts:89](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L89)

#### Parameters

##### ctx

[`IHostContext`](IHostContext.md)

##### key

`string`

##### value

`string`

#### Returns

`Promise`\<`boolean`\>
