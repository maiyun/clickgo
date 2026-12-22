[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/tool](../index.md) / IEventStreamMessage

# Interface: IEventStreamMessage

Defined in: [lib/tool.ts:436](https://github.com/maiyun/clickgo/blob/master/dist/lib/tool.ts#L436)

标准 SSE 帧结构（遵循 WHATWG Server-Sent Events 协议）

## Properties

### data

> **data**: `string`

Defined in: [lib/tool.ts:440](https://github.com/maiyun/clickgo/blob/master/dist/lib/tool.ts#L440)

拼接后的原始 data 文本（多行 data: 以换行连接）

***

### event

> **event**: `string`

Defined in: [lib/tool.ts:438](https://github.com/maiyun/clickgo/blob/master/dist/lib/tool.ts#L438)

事件名（对应 event: 字段，未声明时默认 'message'）

***

### id?

> `optional` **id?**: `string`

Defined in: [lib/tool.ts:444](https://github.com/maiyun/clickgo/blob/master/dist/lib/tool.ts#L444)

事件 ID（对应 id: 字段，用于断线续传）

***

### json?

> `optional` **json?**: `unknown`

Defined in: [lib/tool.ts:442](https://github.com/maiyun/clickgo/blob/master/dist/lib/tool.ts#L442)

data 为合法 JSON 时的解析结果，非 JSON 为 undefined

***

### retry?

> `optional` **retry?**: `number`

Defined in: [lib/tool.ts:446](https://github.com/maiyun/clickgo/blob/master/dist/lib/tool.ts#L446)

服务端建议重连毫秒数（对应 retry: 字段）
