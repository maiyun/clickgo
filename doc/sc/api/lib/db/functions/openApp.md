[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/db](../index.md) / openApp

# Function: openApp()

> **openApp**(`current`, `name?`): `Promise`\<\{ `handleId`: `string`; \} \| `null`\>

Defined in: [lib/db.ts:39](https://github.com/maiyun/clickgo/blob/master/dist/lib/db.ts#L39)

打开当前应用专属隔离数据库（按 config.id 隔离）

## Parameters

### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

当前任务或窗体

### name?

`string` = `'default'`

数据库名，默认为 default

## Returns

`Promise`\<\{ `handleId`: `string`; \} \| `null`\>

数据库句柄，宿主不支持或打开失败返回 null
