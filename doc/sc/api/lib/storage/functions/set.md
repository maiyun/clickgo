[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/storage](../index.md) / set

# Function: set()

> **set**(`current`, `key`, `val`): `Promise`\<`boolean`\>

Defined in: [lib/storage.ts:139](https://github.com/maiyun/clickgo/blob/master/dist/lib/storage.ts#L139)

保存当前应用的持久 KV 数据；Web 默认落 localStorage，Native 落本机 JSON，桌面宿主可映射到云端

## Parameters

### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

当前任务或窗体

### key

`string`

非空存储键，最多 128 个 UTF-16 码元

### val

[`TStorageValue`](../type-aliases/TStorageValue.md)

要保存的 JSON 值（不可为 undefined）

## Returns

`Promise`\<`boolean`\>

是否保存成功
