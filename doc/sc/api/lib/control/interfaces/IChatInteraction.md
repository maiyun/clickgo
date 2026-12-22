[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/control](../index.md) / IChatInteraction

# Interface: IChatInteraction

Defined in: [lib/control.ts:2089](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2089)

聊天底部内联交互卡片（用于 ai-danger 确认、业务审批及 AI 单选/多选/输入提问，紧贴输入框上方不遮挡主界面）

## Properties

### cancellable?

> `optional` **cancellable?**: `boolean`

Defined in: [lib/control.ts:2111](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2111)

是否允许取消或拒绝，默认 true

***

### cancelText?

> `optional` **cancelText?**: `string`

Defined in: [lib/control.ts:2109](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2109)

取消或拒绝按钮文案，缺省使用内置多语言文案

***

### confirmText?

> `optional` **confirmText?**: `string`

Defined in: [lib/control.ts:2107](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2107)

确认或提交按钮文案，缺省使用内置多语言文案

***

### danger?

> `optional` **danger?**: `boolean`

Defined in: [lib/control.ts:2101](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2101)

是否标记为高危确认（使用危险语义色边框与按钮）

***

### data?

> `optional` **data?**: `Record`\<`string`, `unknown`\>

Defined in: [lib/control.ts:2115](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2115)

透传给事件的自定义业务数据

***

### description?

> `optional` **description?**: `string`

Defined in: [lib/control.ts:2099](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2099)

可选说明或风险提示文案

***

### fields?

> `optional` **fields?**: [`IChatInteractionField`](IChatInteractionField.md)[]

Defined in: [lib/control.ts:2105](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2105)

kind='form' 时的交互字段列表

***

### id

> **id**: `string`

Defined in: [lib/control.ts:2091](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2091)

唯一交互 ID，变更时重置内部表单草稿

***

### kind

> **kind**: `"form"` \| `"confirm"`

Defined in: [lib/control.ts:2093](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2093)

交互形态：confirm 确认/审批、form 提问/选择/输入

***

### layout?

> `optional` **layout?**: `"step"` \| `"all"`

Defined in: [lib/control.ts:2095](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2095)

多字段展示模式：step 分步上一题/下一题（默认，仅 1 题时自动直显）、all 全部平铺展开

***

### meta?

> `optional` **meta?**: `object`[]

Defined in: [lib/control.ts:2103](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2103)

可选只读元信息摘要行（如目标控件、动作、关键参数）

#### label

> **label**: `string`

#### value

> **value**: `string`

***

### submitting?

> `optional` **submitting?**: `boolean`

Defined in: [lib/control.ts:2113](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2113)

是否提交中（禁用操作按钮防重）

***

### title

> **title**: `string`

Defined in: [lib/control.ts:2097](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2097)

卡片标题
