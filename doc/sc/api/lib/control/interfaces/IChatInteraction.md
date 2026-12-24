[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/control](../index.md) / IChatInteraction

# Interface: IChatInteraction

Defined in: [lib/control.ts:2158](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2158)

聊天底部内联交互卡片（用于 ai-danger 确认、业务审批及 AI 单选/多选/输入提问，紧贴输入框上方不遮挡主界面）

## Properties

### cancellable?

> `optional` **cancellable?**: `boolean`

Defined in: [lib/control.ts:2180](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2180)

是否允许取消或拒绝，默认 true

***

### cancelText?

> `optional` **cancelText?**: `string`

Defined in: [lib/control.ts:2178](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2178)

取消或拒绝按钮文案，缺省使用内置多语言文案

***

### confirmText?

> `optional` **confirmText?**: `string`

Defined in: [lib/control.ts:2176](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2176)

确认或提交按钮文案，缺省使用内置多语言文案

***

### danger?

> `optional` **danger?**: `boolean`

Defined in: [lib/control.ts:2170](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2170)

是否标记为高危确认（使用危险语义色边框与按钮）

***

### data?

> `optional` **data?**: `Record`\<`string`, `unknown`\>

Defined in: [lib/control.ts:2184](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2184)

透传给事件的自定义业务数据

***

### description?

> `optional` **description?**: `string`

Defined in: [lib/control.ts:2168](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2168)

可选说明或风险提示文案

***

### fields?

> `optional` **fields?**: [`IChatInteractionField`](IChatInteractionField.md)[]

Defined in: [lib/control.ts:2174](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2174)

kind='form' 时的交互字段列表

***

### id

> **id**: `string`

Defined in: [lib/control.ts:2160](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2160)

唯一交互 ID，变更时重置内部表单草稿

***

### kind

> **kind**: `"form"` \| `"confirm"`

Defined in: [lib/control.ts:2162](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2162)

交互形态：confirm 确认/审批、form 提问/选择/输入

***

### layout?

> `optional` **layout?**: `"step"` \| `"all"`

Defined in: [lib/control.ts:2164](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2164)

多字段展示模式：step 分步上一题/下一题（默认，仅 1 题时自动直显）、all 全部平铺展开

***

### meta?

> `optional` **meta?**: `object`[]

Defined in: [lib/control.ts:2172](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2172)

可选只读元信息摘要行（如目标控件、动作、关键参数）

#### label

> **label**: `string`

#### value

> **value**: `string`

***

### submitting?

> `optional` **submitting?**: `boolean`

Defined in: [lib/control.ts:2182](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2182)

是否提交中（禁用操作按钮防重）

***

### title

> **title**: `string`

Defined in: [lib/control.ts:2166](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2166)

卡片标题
