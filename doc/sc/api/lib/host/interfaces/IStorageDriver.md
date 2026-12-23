[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/host](../index.md) / IStorageDriver

# Interface: IStorageDriver

Defined in: [lib/host/types.ts:71](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L71)

应用级 KV 持久存储驱动

## Methods

### all()?

> `optional` **all**(): `Promise`\<`Record`\<`string`, `number`\>\>

Defined in: [lib/host/types.ts:77](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L77)

#### Returns

`Promise`\<`Record`\<`string`, `number`\>\>

***

### clear()?

> `optional` **clear**(`appId`): `Promise`\<`number`\>

Defined in: [lib/host/types.ts:78](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L78)

#### Parameters

##### appId

`string`

#### Returns

`Promise`\<`number`\>

***

### get()

> **get**(`ctx`, `key`): `Promise`\<`false` \| [`IStoredValue`](IStoredValue.md)\<[`TStorageValue`](../type-aliases/TStorageValue.md)\> \| `null`\>

Defined in: [lib/host/types.ts:72](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L72)

#### Parameters

##### ctx

[`IHostContext`](IHostContext.md)

##### key

`string`

#### Returns

`Promise`\<`false` \| [`IStoredValue`](IStoredValue.md)\<[`TStorageValue`](../type-aliases/TStorageValue.md)\> \| `null`\>

***

### keys()?

> `optional` **keys**(`ctx`): `Promise`\<`string`[]\>

Defined in: [lib/host/types.ts:75](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L75)

#### Parameters

##### ctx

[`IHostContext`](IHostContext.md)

#### Returns

`Promise`\<`string`[]\>

***

### list()?

> `optional` **list**(`ctx`): `Promise`\<`Record`\<`string`, `number`\>\>

Defined in: [lib/host/types.ts:76](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L76)

#### Parameters

##### ctx

[`IHostContext`](IHostContext.md)

#### Returns

`Promise`\<`Record`\<`string`, `number`\>\>

***

### remove()

> **remove**(`ctx`, `key`): `Promise`\<`boolean`\>

Defined in: [lib/host/types.ts:74](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L74)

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

Defined in: [lib/host/types.ts:73](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L73)

#### Parameters

##### ctx

[`IHostContext`](IHostContext.md)

##### key

`string`

##### value

[`TStorageValue`](../type-aliases/TStorageValue.md)

#### Returns

`Promise`\<`boolean`\>
