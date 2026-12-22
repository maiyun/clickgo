[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/automation](../index.md) / waitFor

# Function: waitFor()

> **waitFor**(`target`, `name`, `options?`): `Promise`\<[`TAutomationResult`](../type-aliases/TAutomationResult.md)\<[`ISnapshotNode`](../interfaces/ISnapshotNode.md)\>\>

Defined in: [lib/automation.ts:389](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation.ts#L389)

等待指定语义名称的控件在当前活动视图中可见

## Parameters

### target

[`TCurrent`](../../core/type-aliases/TCurrent.md)

目标窗体、面板、控件或任务 ID

### name

`string`

目标控件的 ai-name

### options?

[`IWaitOptions`](../interfaces/IWaitOptions.md) = `{}`

超时、轮询间隔与取消信号

## Returns

`Promise`\<[`TAutomationResult`](../type-aliases/TAutomationResult.md)\<[`ISnapshotNode`](../interfaces/ISnapshotNode.md)\>\>

命中后的语义节点；超时返回 timeout
