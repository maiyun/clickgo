[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/host](../index.md) / IDbDriver

# Interface: IDbDriver

Defined in: lib/host/types.ts:145

数据库（SQLite / 云端关系库）驱动

## Methods

### close()

> **close**(`ctx`, `handleId`): `Promise`\<`boolean`\>

Defined in: lib/host/types.ts:150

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

Defined in: lib/host/types.ts:148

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

Defined in: lib/host/types.ts:146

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

Defined in: lib/host/types.ts:147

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

Defined in: lib/host/types.ts:149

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
