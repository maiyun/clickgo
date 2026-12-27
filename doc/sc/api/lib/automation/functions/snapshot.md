[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/automation](../index.md) / snapshot

# Function: snapshot()

> **snapshot**(`target`): [`TAutomationResult`](../type-aliases/TAutomationResult.md)\<[`ISnapshotResult`](../interfaces/ISnapshotResult.md)\>

Defined in: [lib/automation.ts:224](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation.ts#L224)

采集目标窗体（及活动 Panel、Shadow DOM 与打开浮层）的通用交互快照
无需逐个手写 ai-name，自动发现可见可交互元素，密码自动脱敏，同时返回紧凑文本 tree 视图。

## Parameters

### target

[`TCurrent`](../../core/type-aliases/TCurrent.md)

目标窗体、面板、控件或任务 ID

## Returns

[`TAutomationResult`](../type-aliases/TAutomationResult.md)\<[`ISnapshotResult`](../interfaces/ISnapshotResult.md)\>

通用交互快照结果
