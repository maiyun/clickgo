[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/automation](../index.md) / act

# Function: act()

## Call Signature

> **act**(`target`, `options`): `Promise`\<[`TAutomationResult`](../type-aliases/TAutomationResult.md)\<[`IActResult`](../interfaces/IActResult.md)\>\>

Defined in: [lib/automation.ts:242](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation.ts#L242)

执行单个语义控件操作（自动驱动虚拟指针、高亮边框并在命中 ai-danger 时强制人工确认）

### Parameters

#### target

[`TCurrent`](../../core/type-aliases/TCurrent.md)

目标窗体、面板、控件或任务 ID

#### options

[`IActOptions`](../interfaces/IActOptions.md)

单步动作配置

### Returns

`Promise`\<[`TAutomationResult`](../type-aliases/TAutomationResult.md)\<[`IActResult`](../interfaces/IActResult.md)\>\>

单步执行结果

## Call Signature

> **act**(`target`, `steps`, `options?`): `Promise`\<[`TAutomationResult`](../type-aliases/TAutomationResult.md)\<[`IBatchResult`](../interfaces/IBatchResult.md)\>\>

Defined in: [lib/automation.ts:250](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation.ts#L250)

顺序执行一组语义指令（支持连续动画/操作与 wait 等待，遇错/取消/Esc 即停）

### Parameters

#### target

[`TCurrent`](../../core/type-aliases/TCurrent.md)

目标窗体、面板、控件或任务 ID

#### steps

[`IBatchStep`](../interfaces/IBatchStep.md)[]

有序指令数组（单次最多 MAX_BATCH_STEPS 步）

#### options?

外部取消信号

##### signal?

`AbortSignal`

### Returns

`Promise`\<[`TAutomationResult`](../type-aliases/TAutomationResult.md)\<[`IBatchResult`](../interfaces/IBatchResult.md)\>\>

包含已完成步骤结果与可选中断位置的批量结果
