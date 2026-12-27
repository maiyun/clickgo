[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/automation](../index.md) / waitFor

# Function: waitFor()

> **waitFor**(`target`, `name`, `options?`): `Promise`\<[`TAutomationResult`](../type-aliases/TAutomationResult.md)\<[`ISnapshotNode`](../interfaces/ISnapshotNode.md)\>\>

Defined in: [lib/automation.ts:401](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation.ts#L401)

等待指定名称的可见可交互元素就绪（同时等待窗体 loading 结束且非 disabled）

## Parameters

### target

[`TCurrent`](../../core/type-aliases/TCurrent.md)

目标窗体、面板、控件或任务 ID

### name

`string`

目标元素可读名称（支持精确或包含匹配）

### options?

[`IWaitOptions`](../interfaces/IWaitOptions.md) = `{}`

超时、轮询间隔与取消信号

## Returns

`Promise`\<[`TAutomationResult`](../type-aliases/TAutomationResult.md)\<[`ISnapshotNode`](../interfaces/ISnapshotNode.md)\>\>

命中后的节点；超时返回 timeout
