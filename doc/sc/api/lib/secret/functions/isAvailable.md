[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/secret](../index.md) / isAvailable

# Function: isAvailable()

> **isAvailable**(`current`): `Promise`\<`boolean`\>

Defined in: [lib/secret.ts:34](https://github.com/maiyun/clickgo/blob/master/dist/lib/secret.ts#L34)

查询当前宿主是否提供加密密钥存储服务（Native 为系统密钥链，WebOS 可接云端保险箱）

## Parameters

### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

当前任务或窗体

## Returns

`Promise`\<`boolean`\>

是否可以安全保存敏感字符串
