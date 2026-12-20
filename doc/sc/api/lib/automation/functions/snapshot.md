[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/automation](../index.md) / snapshot

# Function: snapshot()

> **snapshot**(`target`): [`TAutomationResult`](../type-aliases/TAutomationResult.md)\<[`ISnapshotResult`](../interfaces/ISnapshotResult.md)\>

Defined in: [lib/automation.ts:152](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation.ts#L152)

采集目标窗体及其所有当前活动 Panel 的语义快照
仅包含显式标注了 ai-name / data-cg-ai-name 的可见控件，密码框自动脱敏。

## Parameters

### target

[`TCurrent`](../../core/type-aliases/TCurrent.md)

目标窗体、面板、控件或任务 ID

## Returns

[`TAutomationResult`](../type-aliases/TAutomationResult.md)\<[`ISnapshotResult`](../interfaces/ISnapshotResult.md)\>

语义快照结果
