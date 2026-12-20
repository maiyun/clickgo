[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/automation](../index.md) / ISession

# Interface: ISession

Defined in: [lib/automation/types.ts:214](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L214)

自动化会话句柄，封装起止、快照、动作、截屏与等待

## Properties

### act

> **act**: [`ISessionAct`](ISessionAct.md)

Defined in: [lib/automation/types.ts:220](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L220)

***

### capture

> **capture**: (`options?`) => `Promise`\<[`TAutomationResult`](../type-aliases/TAutomationResult.md)\<[`ICaptureResult`](ICaptureResult.md)\>\>

Defined in: [lib/automation/types.ts:221](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L221)

#### Parameters

##### options?

[`ICaptureOptions`](ICaptureOptions.md)

#### Returns

`Promise`\<[`TAutomationResult`](../type-aliases/TAutomationResult.md)\<[`ICaptureResult`](ICaptureResult.md)\>\>

***

### formId

> **formId**: `string`

Defined in: [lib/automation/types.ts:216](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L216)

***

### isActive

> **isActive**: () => `boolean`

Defined in: [lib/automation/types.ts:218](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L218)

#### Returns

`boolean`

***

### signal

> **signal**: `AbortSignal`

Defined in: [lib/automation/types.ts:217](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L217)

***

### snapshot

> **snapshot**: () => [`TAutomationResult`](../type-aliases/TAutomationResult.md)\<[`ISnapshotResult`](ISnapshotResult.md)\>

Defined in: [lib/automation/types.ts:219](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L219)

#### Returns

[`TAutomationResult`](../type-aliases/TAutomationResult.md)\<[`ISnapshotResult`](ISnapshotResult.md)\>

***

### stop

> **stop**: () => `void`

Defined in: [lib/automation/types.ts:223](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L223)

#### Returns

`void`

***

### taskId

> **taskId**: `string`

Defined in: [lib/automation/types.ts:215](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L215)

***

### waitFor

> **waitFor**: (`name`, `options?`) => `Promise`\<[`TAutomationResult`](../type-aliases/TAutomationResult.md)\<[`ISnapshotNode`](ISnapshotNode.md)\>\>

Defined in: [lib/automation/types.ts:222](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L222)

#### Parameters

##### name

`string`

##### options?

[`IWaitOptions`](IWaitOptions.md)

#### Returns

`Promise`\<[`TAutomationResult`](../type-aliases/TAutomationResult.md)\<[`ISnapshotNode`](ISnapshotNode.md)\>\>
