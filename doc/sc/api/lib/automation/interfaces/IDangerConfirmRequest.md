[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/automation](../index.md) / IDangerConfirmRequest

# Interface: IDangerConfirmRequest

Defined in: [lib/automation/types.ts:227](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L227)

命中 ai-danger 控件时交由外部确认器（如 <chat> 底部内联确认卡片）的请求信息

## Properties

### action

> **action**: [`TAction`](../type-aliases/TAction.md)

Defined in: [lib/automation/types.ts:235](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L235)

即将执行的语义动作

***

### actionLabel

> **actionLabel**: `string`

Defined in: [lib/automation/types.ts:237](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L237)

按当前任务语种本地化后的动作展示名

***

### cancelText

> **cancelText**: `string`

Defined in: [lib/automation/types.ts:249](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L249)

本地化后的取消按钮文案

***

### formId

> **formId**: `string`

Defined in: [lib/automation/types.ts:231](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L231)

目标窗体 ID

***

### message

> **message**: `string`

Defined in: [lib/automation/types.ts:241](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L241)

最终高危提示文案（优先 ai-danger 属性值，缺省用框架本地化默认文案）

***

### node

> **node**: [`ISnapshotNode`](ISnapshotNode.md)

Defined in: [lib/automation/types.ts:233](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L233)

目标控件的语义快照节点（含 name、control、label、value、rect、dangerMessage 等）

***

### okText

> **okText**: `string`

Defined in: [lib/automation/types.ts:247](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L247)

本地化后的确认按钮文案

***

### reason?

> `optional` **reason?**: `string`

Defined in: [lib/automation/types.ts:243](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L243)

可选的本次动作附加说明（来自 options.reason）

***

### signal?

> `optional` **signal?**: `AbortSignal`

Defined in: [lib/automation/types.ts:251](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L251)

取消信号（用户按 Esc 接管或会话结束时触发）

***

### taskId

> **taskId**: `string`

Defined in: [lib/automation/types.ts:229](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L229)

所属 App 任务 ID

***

### title

> **title**: `string`

Defined in: [lib/automation/types.ts:239](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L239)

本地化后的确认标题

***

### value?

> `optional` **value?**: `string` \| `number` \| `boolean` \| `string`[]

Defined in: [lib/automation/types.ts:245](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L245)

即将输入或切换的目标值（如有）
