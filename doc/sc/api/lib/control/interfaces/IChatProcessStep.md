[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/control](../index.md) / IChatProcessStep

# Interface: IChatProcessStep

Defined in: [lib/control.ts:2102](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2102)

聊天消息流过程步骤项（思考过程、中间过渡说明或工具调用）

## Properties

### content?

> `optional` **content?**: `string`

Defined in: [lib/control.ts:2108](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2108)

reasoning 或 text 类型的文本内容

***

### cost?

> `optional` **cost?**: `string`

Defined in: [lib/control.ts:2118](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2118)

可选已格式化的成本文本

***

### id

> **id**: `string`

Defined in: [lib/control.ts:2104](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2104)

步骤唯一标识

***

### markdown?

> `optional` **markdown?**: `boolean`

Defined in: [lib/control.ts:2110](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2110)

text 类型是否按 Markdown 渲染

***

### reasoning?

> `optional` **reasoning?**: `string`

Defined in: [lib/control.ts:2114](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2114)

可选附着思考过程（兼容 tool 步自带前置思考）

***

### token?

> `optional` **token?**: [`IChatToken`](IChatToken.md)

Defined in: [lib/control.ts:2116](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2116)

该步 Token 统计

***

### tools?

> `optional` **tools?**: [`IChatToolCall`](IChatToolCall.md)[]

Defined in: [lib/control.ts:2112](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2112)

tool 类型的工具调用列表

***

### type

> **type**: `"text"` \| `"reasoning"` \| `"tool"`

Defined in: [lib/control.ts:2106](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2106)

步骤类型：reasoning 思考片段、tool 工具调用、text 中间过渡说明
