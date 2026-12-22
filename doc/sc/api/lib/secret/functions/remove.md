[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/secret](../index.md) / remove

# Function: remove()

> **remove**(`current`, `key`): `Promise`\<`boolean`\>

Defined in: [lib/secret.ts:89](https://github.com/maiyun/clickgo/blob/master/dist/lib/secret.ts#L89)

删除当前应用的加密记录

## Parameters

### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

当前任务或窗体

### key

`string`

非空存储键，最多 128 个 UTF-16 码元

## Returns

`Promise`\<`boolean`\>

是否删除成功
