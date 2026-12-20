[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/native](../index.md) / once

# Function: once()

> **once**(`current`, `name`, `handler`, `formId?`): `void`

Defined in: [lib/native.ts:542](https://github.com/maiyun/clickgo/blob/master/dist/lib/native.ts#L542)

监听宿主事件（仅触发一次）

## Parameters

### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

当前任务或窗体

### name

`string`

事件名

### handler

(...`param`) => `any`

回调函数

### formId?

`string`

限定某个窗体

## Returns

`void`
