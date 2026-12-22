[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/automation](../index.md) / setDangerConfirmHandler

# Function: setDangerConfirmHandler()

> **setDangerConfirmHandler**(`handler`, `target?`): () => `void`

Defined in: [lib/automation.ts:113](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation.ts#L113)

注册 ai-danger 高危控件的自定义确认处理器（如路由至 <chat> 底部内联确认卡片）
传入 target 时仅绑定到该任务，并在任务销毁时自动清理；省略 target 时作为全局兜底处理器。
处理器返回 true 放行、false 拒绝；返回 null/undefined 时自动回退框架默认确认框。

## Parameters

### handler

[`TDangerConfirmHandler`](../type-aliases/TDangerConfirmHandler.md) \| `null`

确认处理器；传 null 表示移除当前作用域已注册的处理器

### target?

[`TCurrent`](../../core/type-aliases/TCurrent.md)

可选目标窗体、面板、控件或任务 ID

## Returns

用于解除本次注册的清理函数

() => `void`
