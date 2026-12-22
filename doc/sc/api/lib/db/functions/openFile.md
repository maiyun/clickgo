[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/db](../index.md) / openFile

# Function: openFile()

> **openFile**(`current`, `path`): `Promise`\<\{ `handleId`: `string`; \} \| `null`\>

Defined in: [lib/db.ts:57](https://github.com/maiyun/clickgo/blob/master/dist/lib/db.ts#L57)

按 ClickGo 标准虚拟路径打开指定数据库文件（如 /storage/path/to/data.db）

## Parameters

### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

当前任务或窗体

### path

`string`

ClickGo 标准路径

## Returns

`Promise`\<\{ `handleId`: `string`; \} \| `null`\>

数据库句柄，无权限、宿主不支持或打开失败返回 null
