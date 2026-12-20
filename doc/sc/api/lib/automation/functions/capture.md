[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/automation](../index.md) / capture

# Function: capture()

> **capture**(`target`, `options?`): `Promise`\<[`TAutomationResult`](../type-aliases/TAutomationResult.md)\<[`ICaptureResult`](../interfaces/ICaptureResult.md)\>\>

Defined in: [lib/automation.ts:296](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation.ts#L296)

截取目标窗体的可视化图像（零外部依赖，自动脱敏密码框内容）

## Parameters

### target

[`TCurrent`](../../core/type-aliases/TCurrent.md)

目标窗体、面板、控件或任务 ID

### options?

[`ICaptureOptions`](../interfaces/ICaptureOptions.md)

截屏选项

## Returns

`Promise`\<[`TAutomationResult`](../type-aliases/TAutomationResult.md)\<[`ICaptureResult`](../interfaces/ICaptureResult.md)\>\>

含 Blob、dataUrl 与尺寸的结果
