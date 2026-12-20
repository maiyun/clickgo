[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/automation](../index.md) / ISnapshotResult

# Interface: ISnapshotResult

Defined in: lib/automation/types.ts:73

窗体语义快照结果

## Properties

### commands

> **commands**: `string`[]

Defined in: lib/automation/types.ts:89

当前 App 已公开的业务命令名（不含框架保留 UI 命令），有直达命令时建议优先使用

***

### formId

> **formId**: `string`

Defined in: lib/automation/types.ts:79

目标窗体 ID

***

### hash

> **hash**: `string`

Defined in: lib/automation/types.ts:83

窗体当前 formHash

***

### modal

> **modal**: `boolean`

Defined in: lib/automation/types.ts:85

当前是否存在模态遮罩/弹窗锁定

***

### nodes

> **nodes**: [`ISnapshotNode`](ISnapshotNode.md)[]

Defined in: lib/automation/types.ts:91

当前可见且已声明语义的控件节点列表

***

### panels

> **panels**: [`ISnapshotPanel`](ISnapshotPanel.md)[]

Defined in: lib/automation/types.ts:87

当前窗体中全部处于激活状态的 Panel 清单

***

### taskId

> **taskId**: `string`

Defined in: lib/automation/types.ts:77

所属 App 任务 ID

***

### title

> **title**: `string`

Defined in: lib/automation/types.ts:81

窗体标题

***

### version

> **version**: `number`

Defined in: lib/automation/types.ts:75

快照递增版本号，用于检测引用陈旧
