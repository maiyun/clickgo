[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/host](../index.md) / resolveContext

# Function: resolveContext()

> **resolveContext**(`current`): [`IHostContext`](../interfaces/IHostContext.md) \| `null`

Defined in: [lib/host.ts:192](https://github.com/maiyun/clickgo/blob/master/dist/lib/host.ts#L192)

由框架将当前任务或窗体解析为可信宿主上下文；任务不存在或正在退出时返回 null

## Parameters

### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

任务 ID、App、Form 或 sysId

## Returns

[`IHostContext`](../interfaces/IHostContext.md) \| `null`

可信上下文；无效或已退出任务返回 null
