[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/control](../index.md) / IChatProcess

# Interface: IChatProcess

Defined in: [lib/control.ts:2043](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2043)

聊天聚合过程块（将同一回合正文前的思考与多步工具调用折叠为一个可展开区块）

## Properties

### duration?

> `optional` **duration?**: `string`

Defined in: [lib/control.ts:2049](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2049)

可选耗时展示文案（如 3.2s）

***

### status?

> `optional` **status?**: `"error"` \| `"done"` \| `"running"`

Defined in: [lib/control.ts:2047](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2047)

运行状态：running 进行中（默认展开）、done 已完成（默认折叠）、error 异常

***

### steps

> **steps**: [`IChatProcessStep`](IChatProcessStep.md)[]

Defined in: [lib/control.ts:2051](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2051)

按时序排列的思考与工具步骤

***

### title?

> `optional` **title?**: `string`

Defined in: [lib/control.ts:2045](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2045)

可选标题覆写
