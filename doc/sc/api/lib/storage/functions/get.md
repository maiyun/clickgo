[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/storage](../index.md) / get

# Function: get()

> **get**\<`T`\>(`current`, `key`): `Promise`\<`T` \| `null`\>

Defined in: [lib/storage.ts:114](https://github.com/maiyun/clickgo/blob/master/dist/lib/storage.ts#L114)

读取当前应用的持久 KV 数据；按 config.id 隔离（无 id 时回退任务路径），自动路由到当前宿主存储驱动

## Type Parameters

### T

`T` *extends* [`TStorageValue`](../type-aliases/TStorageValue.md) = [`TStorageValue`](../type-aliases/TStorageValue.md)

## Parameters

### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

当前任务或窗体

### key

`string`

非空存储键，最多 128 个 UTF-16 码元

## Returns

`Promise`\<`T` \| `null`\>

已保存的 JSON 值；未找到或读取失败返回 null
