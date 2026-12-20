[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/native](../index.md) / getListenerList

# Function: getListenerList()

> **getListenerList**(`taskId?`): `Record`\<`string`, `Record`\<`string`, `Record`\<`string`, `number`\>\>\>

Defined in: [lib/native.ts:559](https://github.com/maiyun/clickgo/blob/master/dist/lib/native.ts#L559)

获取当前宿主事件监听统计

## Parameters

### taskId?

[`TCurrent`](../../core/type-aliases/TCurrent.md)

指定任务，留空返回全部

## Returns

`Record`\<`string`, `Record`\<`string`, `Record`\<`string`, `number`\>\>\>

按任务和窗体汇总的监听计数
