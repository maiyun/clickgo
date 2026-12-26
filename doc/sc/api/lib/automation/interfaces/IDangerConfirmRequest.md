[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/automation](../index.md) / IDangerConfirmRequest

# Interface: IDangerConfirmRequest

Defined in: [lib/automation/types.ts:205](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L205)

命中 ai-danger 控件时交由外部确认器（如 <chat> 底部内联确认卡片）的请求信息

## Properties

### action

> **action**: [`TAction`](../type-aliases/TAction.md)

Defined in: [lib/automation/types.ts:213](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L213)

即将执行的语义动作

***

### actionLabel

> **actionLabel**: `string`

Defined in: [lib/automation/types.ts:215](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L215)

按当前任务语种本地化后的动作展示名

***

### cancelText

> **cancelText**: `string`

Defined in: [lib/automation/types.ts:227](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L227)

本地化后的取消按钮文案

***

### formId

> **formId**: `string`

Defined in: [lib/automation/types.ts:209](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L209)

目标窗体 ID

***

### message

> **message**: `string`

Defined in: [lib/automation/types.ts:219](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L219)

最终高危提示文案（优先 ai-danger 属性值，缺省用框架本地化默认文案）

***

### node

> **node**: [`ISnapshotNode`](ISnapshotNode.md)

Defined in: [lib/automation/types.ts:211](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L211)

目标控件的语义快照节点（含 name、control、label、value、rect、dangerMessage 等）

***

### okText

> **okText**: `string`

Defined in: [lib/automation/types.ts:225](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L225)

本地化后的确认按钮文案

***

### reason?

> `optional` **reason?**: `string`

Defined in: [lib/automation/types.ts:221](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L221)

可选的本次动作附加说明（来自 options.reason）

***

### signal?

> `optional` **signal?**: `AbortSignal`

Defined in: [lib/automation/types.ts:229](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L229)

取消信号（用户按 Esc 接管或会话结束时触发）

***

### taskId

> **taskId**: `string`

Defined in: [lib/automation/types.ts:207](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L207)

所属 App 任务 ID

***

### title

> **title**: `string`

Defined in: [lib/automation/types.ts:217](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L217)

本地化后的确认标题

***

### value?

> `optional` **value?**: `string` \| `number` \| `boolean` \| `string`[]

Defined in: [lib/automation/types.ts:223](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L223)

即将输入或切换的目标值（如有）
