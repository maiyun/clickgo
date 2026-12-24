[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/control](../index.md) / IChatInteractionSubmitEvent

# Interface: IChatInteractionSubmitEvent

Defined in: [lib/control.ts:2310](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2310)

聊天底部内联交互卡片提交事件

## Properties

### detail

> **detail**: `object`

Defined in: [lib/control.ts:2311](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2311)

#### confirmed

> **confirmed**: `boolean`

kind='confirm' 确认通过时为 true；kind='form' 提交成功时同样为 true

#### interaction

> **interaction**: [`IChatInteraction`](IChatInteraction.md)

#### values

> **values**: `Record`\<`string`, `string` \| `string`[]\>

各字段键到最终提交值的映射（confirm 形态为空对象）
