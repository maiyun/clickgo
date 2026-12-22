[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/db](../index.md) / query

# Function: query()

> **query**(`current`, `handleId`, `sql`, `params?`): `Promise`\<`Record`\<`string`, `any`\> \| `null`\>

Defined in: [lib/db.ts:104](https://github.com/maiyun/clickgo/blob/master/dist/lib/db.ts#L104)

执行查询语句（SELECT）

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

查询结果，失败返回 null
