[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/tool](../index.md) / IEventStreamEndInfo

# Interface: IEventStreamEndInfo

Defined in: [lib/tool.ts:466](https://github.com/maiyun/clickgo/blob/master/dist/lib/tool.ts#L466)

SSE 流结束信息

## Properties

### aborted

> **aborted**: `boolean`

Defined in: [lib/tool.ts:468](https://github.com/maiyun/clickgo/blob/master/dist/lib/tool.ts#L468)

是否由调用方主动调用 AbortController.abort() 中止

***

### lastEventId

> **lastEventId**: `string`

Defined in: [lib/tool.ts:470](https://github.com/maiyun/clickgo/blob/master/dist/lib/tool.ts#L470)

流期间收到的最后一条有效事件 ID
