[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/control](../index.md) / IChatProcess

# Interface: IChatProcess

Defined in: [lib/control.ts:2112](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2112)

聊天聚合过程块（将同一回合正文前的思考与多步工具调用折叠为一个可展开区块）

## Properties

### duration?

> `optional` **duration?**: `string`

Defined in: [lib/control.ts:2118](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2118)

可选耗时展示文案（如 3.2s）

***

### status?

> `optional` **status?**: `"error"` \| `"done"` \| `"running"`

Defined in: [lib/control.ts:2116](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2116)

运行状态：running 进行中（默认展开）、done 已完成（默认折叠）、error 异常

***

### steps

> **steps**: [`IChatProcessStep`](IChatProcessStep.md)[]

Defined in: [lib/control.ts:2120](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2120)

按时序排列的思考与工具步骤

***

### title?

> `optional` **title?**: `string`

Defined in: [lib/control.ts:2114](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2114)

可选标题覆写
