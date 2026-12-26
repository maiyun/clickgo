[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/automation](../index.md) / ISession

# Interface: ISession

Defined in: [lib/automation/types.ts:269](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L269)

自动化会话句柄，封装起止、快照、动作、截屏与等待

## Properties

### act

> **act**: [`ISessionAct`](ISessionAct.md)

Defined in: [lib/automation/types.ts:275](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L275)

***

### capture

> **capture**: (`options?`) => `Promise`\<[`TAutomationResult`](../type-aliases/TAutomationResult.md)\<[`ICaptureResult`](ICaptureResult.md)\>\>

Defined in: [lib/automation/types.ts:276](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L276)

#### Parameters

##### options?

[`ICaptureOptions`](ICaptureOptions.md)

#### Returns

`Promise`\<[`TAutomationResult`](../type-aliases/TAutomationResult.md)\<[`ICaptureResult`](ICaptureResult.md)\>\>

***

### formId

> **formId**: `string`

Defined in: [lib/automation/types.ts:271](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L271)

***

### isActive

> **isActive**: () => `boolean`

Defined in: [lib/automation/types.ts:273](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L273)

#### Returns

`boolean`

***

### signal

> **signal**: `AbortSignal`

Defined in: [lib/automation/types.ts:272](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L272)

***

### snapshot

> **snapshot**: () => [`TAutomationResult`](../type-aliases/TAutomationResult.md)\<[`ISnapshotResult`](ISnapshotResult.md)\>

Defined in: [lib/automation/types.ts:274](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L274)

#### Returns

[`TAutomationResult`](../type-aliases/TAutomationResult.md)\<[`ISnapshotResult`](ISnapshotResult.md)\>

***

### stop

> **stop**: () => `void`

Defined in: [lib/automation/types.ts:278](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L278)

#### Returns

`void`

***

### taskId

> **taskId**: `string`

Defined in: [lib/automation/types.ts:270](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L270)

***

### waitFor

> **waitFor**: (`name`, `options?`) => `Promise`\<[`TAutomationResult`](../type-aliases/TAutomationResult.md)\<[`ISnapshotNode`](ISnapshotNode.md)\>\>

Defined in: [lib/automation/types.ts:277](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L277)

#### Parameters

##### name

`string`

##### options?

[`IWaitOptions`](IWaitOptions.md)

#### Returns

`Promise`\<[`TAutomationResult`](../type-aliases/TAutomationResult.md)\<[`ISnapshotNode`](ISnapshotNode.md)\>\>
