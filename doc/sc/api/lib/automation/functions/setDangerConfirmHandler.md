[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/automation](../index.md) / setDangerConfirmHandler

# Function: setDangerConfirmHandler()

> **setDangerConfirmHandler**(`handler`, `target?`): () => `void`

Defined in: [lib/automation.ts:110](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation.ts#L110)

注册自定义高危操作确认处理器（供内嵌 <chat> 面板的应用将确认渲染为底部内联确认卡片）

## Parameters

### handler

[`TDangerConfirmHandler`](../type-aliases/TDangerConfirmHandler.md) \| `null`

确认回调；传 null 清除。回调返回 true 放行、false 拒绝，返回 null/undefined 自动回退系统确认框

### target?

[`TCurrent`](../../core/type-aliases/TCurrent.md)

可选限定目标任务或窗体；省略时作为全局兜底处理器

## Returns

注销函数

() => `void`
