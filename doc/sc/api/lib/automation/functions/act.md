[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/automation](../index.md) / act

# Function: act()

## Call Signature

> **act**(`target`, `options`): `Promise`\<[`TAutomationResult`](../type-aliases/TAutomationResult.md)\<[`IActResult`](../interfaces/IActResult.md)\>\>

Defined in: [lib/automation.ts:238](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation.ts#L238)

执行单步通用 UI 原子操作（支持 click/dblclick/rightclick/hover/type/press/drag/scroll/wait）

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

Defined in: [lib/automation.ts:246](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation.ts#L246)

顺序执行一组通用 UI 指令（遇错/取消/Esc 即停）

### Parameters

#### target

[`TCurrent`](../../core/type-aliases/TCurrent.md)

目标窗体、面板、控件或任务 ID

#### steps

[`IActOptions`](../interfaces/IActOptions.md)[]

有序指令数组（单次最多 MAX_BATCH_STEPS 步）

#### options?

外部取消信号

##### signal?

`AbortSignal`

### Returns

`Promise`\<[`TAutomationResult`](../type-aliases/TAutomationResult.md)\<[`IBatchResult`](../interfaces/IBatchResult.md)\>\>

包含已完成步骤结果与可选中断位置的批量结果
