[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/automation](../index.md) / ISessionAct

# Interface: ISessionAct()

Defined in: [lib/automation/types.ts:291](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L291)

会话内 act 重载签名（支持单步或批量顺序指令）

## Call Signature

> **ISessionAct**(`options`): `Promise`\<[`TAutomationResult`](../type-aliases/TAutomationResult.md)\<[`IActResult`](IActResult.md)\>\>

Defined in: [lib/automation/types.ts:292](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L292)

会话内 act 重载签名（支持单步或批量顺序指令）

### Parameters

#### options

[`IActOptions`](IActOptions.md)

### Returns

`Promise`\<[`TAutomationResult`](../type-aliases/TAutomationResult.md)\<[`IActResult`](IActResult.md)\>\>

## Call Signature

> **ISessionAct**(`steps`, `options?`): `Promise`\<[`TAutomationResult`](../type-aliases/TAutomationResult.md)\<[`IBatchResult`](IBatchResult.md)\>\>

Defined in: [lib/automation/types.ts:293](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L293)

会话内 act 重载签名（支持单步或批量顺序指令）

### Parameters

#### steps

[`IActOptions`](IActOptions.md)[]

#### options?

##### signal?

`AbortSignal`

### Returns

`Promise`\<[`TAutomationResult`](../type-aliases/TAutomationResult.md)\<[`IBatchResult`](IBatchResult.md)\>\>
