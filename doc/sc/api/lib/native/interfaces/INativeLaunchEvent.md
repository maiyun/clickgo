[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/native](../index.md) / INativeLaunchEvent

# Interface: INativeLaunchEvent

Defined in: [lib/native/events.ts:13](https://github.com/maiyun/clickgo/blob/master/dist/lib/native/events.ts#L13)

普通 GUI 启动请求；CLI/stdio 由 Native 单独处理，不投递此事件

## Properties

### args

> **args**: `string`[]

Defined in: [lib/native/events.ts:18](https://github.com/maiyun/clickgo/blob/master/dist/lib/native/events.ts#L18)

去掉可执行文件和开发入口后的业务参数，保留顺序

***

### cwd

> **cwd**: `string`

Defined in: [lib/native/events.ts:20](https://github.com/maiyun/clickgo/blob/master/dist/lib/native/events.ts#L20)

原生绝对工作目录，参数中的相对路径以此为基准

***

### requestId

> **requestId**: `number`

Defined in: [lib/native/events.ts:15](https://github.com/maiyun/clickgo/blob/master/dist/lib/native/events.ts#L15)

本进程内请求 ID；同一次启动的文件事件使用相同 ID

***

### source

> **source**: `"startup"` \| `"second-instance"`

Defined in: [lib/native/events.ts:16](https://github.com/maiyun/clickgo/blob/master/dist/lib/native/events.ts#L16)
