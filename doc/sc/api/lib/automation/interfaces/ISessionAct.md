[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/automation](../index.md) / ISessionAct

# Interface: ISessionAct()

Defined in: lib/automation/types.ts:208

会话级 act 方法重载接口：单步返回 IActResult，数组返回 IBatchResult

## Call Signature

> **ISessionAct**(`options`): `Promise`\<[`TAutomationResult`](../type-aliases/TAutomationResult.md)\<[`IActResult`](IActResult.md)\>\>

Defined in: lib/automation/types.ts:209

会话级 act 方法重载接口：单步返回 IActResult，数组返回 IBatchResult

### Parameters

#### options

[`IActOptions`](IActOptions.md)

### Returns

`Promise`\<[`TAutomationResult`](../type-aliases/TAutomationResult.md)\<[`IActResult`](IActResult.md)\>\>

## Call Signature

> **ISessionAct**(`steps`, `options?`): `Promise`\<[`TAutomationResult`](../type-aliases/TAutomationResult.md)\<[`IBatchResult`](IBatchResult.md)\>\>

Defined in: lib/automation/types.ts:210

会话级 act 方法重载接口：单步返回 IActResult，数组返回 IBatchResult

### Parameters

#### steps

[`IBatchStep`](IBatchStep.md)[]

#### options?

##### signal?

`AbortSignal`

### Returns

`Promise`\<[`TAutomationResult`](../type-aliases/TAutomationResult.md)\<[`IBatchResult`](IBatchResult.md)\>\>
