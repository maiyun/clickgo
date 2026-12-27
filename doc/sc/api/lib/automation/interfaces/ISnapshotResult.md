[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/automation](../index.md) / ISnapshotResult

# Interface: ISnapshotResult

Defined in: [lib/automation/types.ts:91](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L91)

窗体通用交互快照结果

## Properties

### commands

> **commands**: `string`[]

Defined in: [lib/automation/types.ts:111](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L111)

当前 App 已公开的业务命令名（不含框架保留 UI 命令）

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

### loading

> **loading**: `boolean`

Defined in: [lib/automation/types.ts:105](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L105)

当前窗体是否处于全局 loading 状态

***

### modal

> **modal**: `boolean`

Defined in: [lib/automation/types.ts:103](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L103)

当前是否存在模态遮罩/弹窗锁定

***

### nodes

> **nodes**: [`ISnapshotNode`](ISnapshotNode.md)[]

Defined in: [lib/automation/types.ts:113](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L113)

当前可见的可交互节点列表（含已展开的系统浮层与 Shadow DOM）

***

### notices?

> `optional` **notices?**: [`IAutomationNotice`](IAutomationNotice.md)[]

Defined in: [lib/automation/types.ts:117](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L117)

最近几秒内弹出的提示或报错反馈（如前端校验 alert / 后端错误 dialog）

***

### panels

> **panels**: [`ISnapshotPanel`](ISnapshotPanel.md)[]

Defined in: [lib/automation/types.ts:109](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L109)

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

### tree

> **tree**: `string`

Defined in: [lib/automation/types.ts:115](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L115)

面向大模型的紧凑文本序列化视图

***

### version

> **version**: `number`

Defined in: [lib/automation/types.ts:93](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L93)

快照递增版本号，用于检测引用陈旧

***

### viewport

> **viewport**: `object`

Defined in: [lib/automation/types.ts:107](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L107)

当前视口尺寸（辅助坐标点击与拖拽）

#### height

> **height**: `number`

#### width

> **width**: `number`
