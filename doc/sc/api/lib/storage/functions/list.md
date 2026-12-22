[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/storage](../index.md) / list

# Function: list()

> **list**(`current`): `Promise`\<`Record`\<`string`, `number`\>\>

Defined in: [lib/storage.ts:196](https://github.com/maiyun/clickgo/blob/master/dist/lib/storage.ts#L196)

获取当前应用各键占用的字节数映射；宿主驱动未统计体积时以 0 填充

## Parameters

### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

当前任务或窗体

## Returns

`Promise`\<`Record`\<`string`, `number`\>\>

key 到字节数的映射
