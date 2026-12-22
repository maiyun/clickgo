[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/automation](../index.md) / start

# Function: start()

> **start**(`target`, `options?`): [`ISession`](../interfaces/ISession.md) \| `null`

Defined in: [lib/automation.ts:444](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation.ts#L444)

启动可视化自动化会话：显示顶层虚拟指针、状态提示条并启用 Esc 一键接管

## Parameters

### target

[`TCurrent`](../../core/type-aliases/TCurrent.md)

目标窗体、面板、控件或任务 ID

### options?

[`IStartOptions`](../interfaces/IStartOptions.md) = `{}`

会话标签、空闲超时与外部取消信号

## Returns

[`ISession`](../interfaces/ISession.md) \| `null`

会话句柄；目标窗体不可用时返回 null
