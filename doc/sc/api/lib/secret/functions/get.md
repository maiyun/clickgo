[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/secret](../index.md) / get

# Function: get()

> **get**(`current`, `key`): `Promise`\<`string` \| `false` \| `null`\>

Defined in: [lib/secret.ts:52](https://github.com/maiyun/clickgo/blob/master/dist/lib/secret.ts#L52)

读取当前应用的加密字符串，按 config.id 隔离

## Parameters

### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

当前任务或窗体

### key

`string`

非空存储键，最多 128 个 UTF-16 码元

## Returns

`Promise`\<`string` \| `false` \| `null`\>

解密后的字符串；未找到为 null；缺少稳定 App ID、宿主不支持或读取失败为 false
