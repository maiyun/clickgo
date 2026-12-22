[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/db](../index.md) / execute

# Function: execute()

> **execute**(`current`, `handleId`, `sql`, `params?`): `Promise`\<`Record`\<`string`, `any`\> \| `null`\>

Defined in: [lib/db.ts:82](https://github.com/maiyun/clickgo/blob/master/dist/lib/db.ts#L82)

执行写语句（INSERT / UPDATE / DELETE / DDL）

## Parameters

### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

当前任务或窗体

### handleId

`string`

数据库句柄 ID

### sql

`string`

SQL 语句

### params?

`any`[] = `[]`

绑定参数列表

## Returns

`Promise`\<`Record`\<`string`, `any`\> \| `null`\>

执行结果，失败返回 null
