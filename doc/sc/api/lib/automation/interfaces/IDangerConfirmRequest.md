[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/automation](../index.md) / IDangerConfirmRequest

# Interface: IDangerConfirmRequest

Defined in: [lib/automation/types.ts:257](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L257)

高危操作自定义确认请求（供应用内嵌 AI 聊天面板渲染内联确认卡片）

## Properties

### action

> **action**: [`TAction`](../type-aliases/TAction.md)

Defined in: [lib/automation/types.ts:265](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L265)

拟执行的动作标识

***

### actionLabel

> **actionLabel**: `string`

Defined in: [lib/automation/types.ts:267](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L267)

拟执行动作的本地化展示文案

***

### cancelText

> **cancelText**: `string`

Defined in: [lib/automation/types.ts:277](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L277)

取消按钮本地化文案

***

### formId

> **formId**: `string`

Defined in: [lib/automation/types.ts:261](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L261)

目标窗体 ID

***

### message

> **message**: `string`

Defined in: [lib/automation/types.ts:271](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L271)

高危警示说明（优先取 ai-danger 文案）

***

### node

> **node**: [`ISnapshotNode`](ISnapshotNode.md)

Defined in: [lib/automation/types.ts:263](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L263)

触发高危确认的目标节点信息

***

### okText

> **okText**: `string`

Defined in: [lib/automation/types.ts:275](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L275)

确认按钮本地化文案

***

### reason?

> `optional` **reason?**: `string`

Defined in: [lib/automation/types.ts:273](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L273)

可选：调用方附带的业务原因

***

### signal?

> `optional` **signal?**: `AbortSignal`

Defined in: [lib/automation/types.ts:279](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L279)

取消信号（用户按 Esc 接管或会话结束时触发）

***

### taskId

> **taskId**: `string`

Defined in: [lib/automation/types.ts:259](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L259)

所属 App 任务 ID

***

### title

> **title**: `string`

Defined in: [lib/automation/types.ts:269](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L269)

高危确认框标题
