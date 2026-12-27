[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/control](../index.md) / IChatProcessStep

# Interface: IChatProcessStep

Defined in: [lib/control.ts:2102](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2102)

聊天消息流过程步骤项（思考过程或工具调用）

## Properties

### content?

> `optional` **content?**: `string`

Defined in: [lib/control.ts:2108](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2108)

reasoning 类型的思考文本

***

### id

> **id**: `string`

Defined in: [lib/control.ts:2104](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2104)

步骤唯一标识

***

### reasoning?

> `optional` **reasoning?**: `string`

Defined in: [lib/control.ts:2112](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2112)

可选附着思考过程（兼容 tool 步自带前置思考）

***

### token?

> `optional` **token?**: [`IChatToken`](IChatToken.md)

Defined in: [lib/control.ts:2114](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2114)

该步 Token 统计

***

### tools?

> `optional` **tools?**: [`IChatToolCall`](IChatToolCall.md)[]

Defined in: [lib/control.ts:2110](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2110)

tool 类型的工具调用列表

***

### type

> **type**: `"reasoning"` \| `"tool"`

Defined in: [lib/control.ts:2106](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2106)

步骤类型：reasoning 思考片段、tool 工具调用
