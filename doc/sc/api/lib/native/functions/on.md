[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/native](../index.md) / on

# Function: on()

> **on**(`current`, `name`, `handler`, `once?`, `formId?`): `void`

Defined in: [lib/native.ts:456](https://github.com/maiyun/clickgo/blob/master/dist/lib/native.ts#L456)

监听 Rust 宿主推送的事件，按任务 ID 自动隔离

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

### once?

`boolean` = `false`

是否只触发一次

### formId?

`string`

限定某个窗体，窗体关闭时自动解绑

## Returns

`void`
