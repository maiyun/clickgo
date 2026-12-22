[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/automation](../index.md) / run

# Function: run()

> **run**\<`T`\>(`target`, `runner`, `options?`): `Promise`\<[`TAutomationResult`](../type-aliases/TAutomationResult.md)\<`T`\>\>

Defined in: [lib/automation.ts:526](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation.ts#L526)

托管运行一段多步 UI 自动化脚本：自动启动虚拟指针场景，并在结束或中断后自动收起指针

## Type Parameters

### T

`T`

## Parameters

### target

[`TCurrent`](../../core/type-aliases/TCurrent.md)

目标窗体、面板、控件或任务 ID

### runner

(`session`) => `Promise`\<`T`\>

接收会话句柄的异步脚本函数

### options?

[`IStartOptions`](../interfaces/IStartOptions.md) = `{}`

会话启动配置

## Returns

`Promise`\<[`TAutomationResult`](../type-aliases/TAutomationResult.md)\<`T`\>\>

脚本返回值；目标窗体不可用时返回 unavailable 失败结果
