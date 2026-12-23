[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/host](../index.md) / IDbDriver

# Interface: IDbDriver

Defined in: [lib/host/types.ts:151](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L151)

数据库（SQLite / 云端关系库）驱动

## Methods

### close()

> **close**(`ctx`, `handleId`): `Promise`\<`boolean`\>

Defined in: [lib/host/types.ts:156](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L156)

#### Parameters

##### ctx

[`IHostContext`](IHostContext.md)

##### handleId

`string`

#### Returns

`Promise`\<`boolean`\>

***

### execute()

> **execute**(`ctx`, `handleId`, `sql`, `params?`): `Promise`\<`Record`\<`string`, `any`\> \| `null`\>

Defined in: [lib/host/types.ts:154](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L154)

#### Parameters

##### ctx

[`IHostContext`](IHostContext.md)

##### handleId

`string`

##### sql

`string`

##### params?

`any`[]

#### Returns

`Promise`\<`Record`\<`string`, `any`\> \| `null`\>

***

### openApp()

> **openApp**(`ctx`, `name?`): `Promise`\<\{ `handleId`: `string`; \} \| `null`\>

Defined in: [lib/host/types.ts:152](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L152)

#### Parameters

##### ctx

[`IHostContext`](IHostContext.md)

##### name?

`string`

#### Returns

`Promise`\<\{ `handleId`: `string`; \} \| `null`\>

***

### openFile()?

> `optional` **openFile**(`ctx`, `path`): `Promise`\<\{ `handleId`: `string`; \} \| `null`\>

Defined in: [lib/host/types.ts:153](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L153)

#### Parameters

##### ctx

[`IHostContext`](IHostContext.md)

##### path

`string`

#### Returns

`Promise`\<\{ `handleId`: `string`; \} \| `null`\>

***

### query()

> **query**(`ctx`, `handleId`, `sql`, `params?`): `Promise`\<`Record`\<`string`, `any`\> \| `null`\>

Defined in: [lib/host/types.ts:155](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L155)

#### Parameters

##### ctx

[`IHostContext`](IHostContext.md)

##### handleId

`string`

##### sql

`string`

##### params?

`any`[]

#### Returns

`Promise`\<`Record`\<`string`, `any`\> \| `null`\>
