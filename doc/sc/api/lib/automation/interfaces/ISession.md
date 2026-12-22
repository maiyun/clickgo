[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/automation](../index.md) / ISession

# Interface: ISession

Defined in: [lib/automation/types.ts:247](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L247)

自动化会话句柄，封装起止、快照、动作、截屏与等待

## Properties

### act

> **act**: [`ISessionAct`](ISessionAct.md)

Defined in: [lib/automation/types.ts:253](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L253)

***

### capture

> **capture**: (`options?`) => `Promise`\<[`TAutomationResult`](../type-aliases/TAutomationResult.md)\<[`ICaptureResult`](ICaptureResult.md)\>\>

Defined in: [lib/automation/types.ts:254](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L254)

#### Parameters

##### options?

[`ICaptureOptions`](ICaptureOptions.md)

#### Returns

`Promise`\<[`TAutomationResult`](../type-aliases/TAutomationResult.md)\<[`ICaptureResult`](ICaptureResult.md)\>\>

***

### formId

> **formId**: `string`

Defined in: [lib/automation/types.ts:249](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L249)

***

### isActive

> **isActive**: () => `boolean`

Defined in: [lib/automation/types.ts:251](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L251)

#### Returns

`boolean`

***

### signal

> **signal**: `AbortSignal`

Defined in: [lib/automation/types.ts:250](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L250)

***

### snapshot

> **snapshot**: () => [`TAutomationResult`](../type-aliases/TAutomationResult.md)\<[`ISnapshotResult`](ISnapshotResult.md)\>

Defined in: [lib/automation/types.ts:252](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L252)

#### Returns

[`TAutomationResult`](../type-aliases/TAutomationResult.md)\<[`ISnapshotResult`](ISnapshotResult.md)\>

***

### stop

> **stop**: () => `void`

Defined in: [lib/automation/types.ts:256](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L256)

#### Returns

`void`

***

### taskId

> **taskId**: `string`

Defined in: [lib/automation/types.ts:248](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L248)

***

### waitFor

> **waitFor**: (`name`, `options?`) => `Promise`\<[`TAutomationResult`](../type-aliases/TAutomationResult.md)\<[`ISnapshotNode`](ISnapshotNode.md)\>\>

Defined in: [lib/automation/types.ts:255](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L255)

#### Parameters

##### name

`string`

##### options?

[`IWaitOptions`](IWaitOptions.md)

#### Returns

`Promise`\<[`TAutomationResult`](../type-aliases/TAutomationResult.md)\<[`ISnapshotNode`](ISnapshotNode.md)\>\>
