[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/automation](../index.md) / ISnapshotResult

# Interface: ISnapshotResult

Defined in: [lib/automation/types.ts:91](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L91)

窗体语义快照结果

## Properties

### commands

> **commands**: `string`[]

Defined in: [lib/automation/types.ts:107](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L107)

当前 App 已公开的业务命令名（不含框架保留 UI 命令），有直达命令时建议优先使用

***

### formId

> **formId**: `string`

Defined in: [lib/automation/types.ts:97](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L97)

目标窗体 ID

***

### hash

> **hash**: `string`

Defined in: [lib/automation/types.ts:101](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L101)

窗体当前 formHash

***

### modal

> **modal**: `boolean`

Defined in: [lib/automation/types.ts:103](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L103)

当前是否存在模态遮罩/弹窗锁定

***

### nodes

> **nodes**: [`ISnapshotNode`](ISnapshotNode.md)[]

Defined in: [lib/automation/types.ts:109](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L109)

当前可见且已声明语义的控件节点列表

***

### notices?

> `optional` **notices?**: [`IAutomationNotice`](IAutomationNotice.md)[]

Defined in: [lib/automation/types.ts:111](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L111)

最近几秒内弹出的提示或报错反馈（如前端校验 alert / 后端错误 dialog）

***

### panels

> **panels**: [`ISnapshotPanel`](ISnapshotPanel.md)[]

Defined in: [lib/automation/types.ts:105](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L105)

当前窗体中全部处于激活状态的 Panel 清单

***

### taskId

> **taskId**: `string`

Defined in: [lib/automation/types.ts:95](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L95)

所属 App 任务 ID

***

### title

> **title**: `string`

Defined in: [lib/automation/types.ts:99](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L99)

窗体标题

***

### version

> **version**: `number`

Defined in: [lib/automation/types.ts:93](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L93)

快照递增版本号，用于检测引用陈旧
