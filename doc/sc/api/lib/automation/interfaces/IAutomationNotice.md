[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/automation](../index.md) / IAutomationNotice

# Interface: IAutomationNotice

Defined in: [lib/automation/types.ts:39](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L39)

动作执行或快照采集到的前端提示/弹窗反馈

## Properties

### kind

> **kind**: `"dialog"` \| `"alert"`

Defined in: [lib/automation/types.ts:41](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L41)

反馈来源：toast 提示或模态弹窗

***

### message

> **message**: `string`

Defined in: [lib/automation/types.ts:45](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L45)

提示或报错正文

***

### type?

> `optional` **type?**: `string`

Defined in: [lib/automation/types.ts:43](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L43)

可选提示语义类型（如 warning/danger/primary）
