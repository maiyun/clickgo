[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/secret](../index.md) / set

# Function: set()

> **set**(`current`, `key`, `value`): `Promise`\<`boolean`\>

Defined in: [lib/secret.ts:71](https://github.com/maiyun/clickgo/blob/master/dist/lib/secret.ts#L71)

加密保存敏感字符串，按 config.id 隔离，宿主不支持时不回退明文

## Parameters

### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

当前任务或窗体

### key

`string`

非空存储键，最多 128 个 UTF-16 码元

### value

`string`

敏感字符串

## Returns

`Promise`\<`boolean`\>

是否保存成功
