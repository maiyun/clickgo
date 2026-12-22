[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/native](../index.md) / db

# Variable: db

> `const` **db**: `object`

Defined in: [lib/native.ts:980](https://github.com/maiyun/clickgo/blob/master/dist/lib/native.ts#L980)

本地内置 SQLite（支持按 appId 自动隔离与外部文件）

## Type Declaration

### close

> **close**: (`current`, `handleId`) => `Promise`\<`boolean`\>

#### Parameters

##### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

##### handleId

`string`

#### Returns

`Promise`\<`boolean`\>

### execute

> **execute**: (`current`, `handleId`, `sql`, `params`) => `Promise`\<`Record`\<`string`, `any`\> \| `null`\>

#### Parameters

##### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

##### handleId

`string`

##### sql

`string`

##### params?

`any`[] = `[]`

#### Returns

`Promise`\<`Record`\<`string`, `any`\> \| `null`\>

### openApp

> **openApp**: (`current`, `name`) => `Promise`\<\{ `handleId`: `string`; \} \| `null`\>

#### Parameters

##### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

##### name?

`string` = `'default'`

#### Returns

`Promise`\<\{ `handleId`: `string`; \} \| `null`\>

### openFile

> **openFile**: (`current`, `path`) => `Promise`\<\{ `handleId`: `string`; \} \| `null`\>

#### Parameters

##### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

##### path

`string`

#### Returns

`Promise`\<\{ `handleId`: `string`; \} \| `null`\>

### query

> **query**: (`current`, `handleId`, `sql`, `params`) => `Promise`\<`Record`\<`string`, `any`\> \| `null`\>

#### Parameters

##### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

##### handleId

`string`

##### sql

`string`

##### params?

`any`[] = `[]`

#### Returns

`Promise`\<`Record`\<`string`, `any`\> \| `null`\>
