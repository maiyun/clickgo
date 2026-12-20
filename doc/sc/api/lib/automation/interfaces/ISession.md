[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/automation](../index.md) / ISession

# Interface: ISession

Defined in: lib/automation/types.ts:214

自动化会话句柄，封装起止、快照、动作、截屏与等待

## Properties

### act

> **act**: [`ISessionAct`](ISessionAct.md)

Defined in: lib/automation/types.ts:220

***

### capture

> **capture**: (`options?`) => `Promise`\<[`TAutomationResult`](../type-aliases/TAutomationResult.md)\<[`ICaptureResult`](ICaptureResult.md)\>\>

Defined in: lib/automation/types.ts:221

#### Parameters

##### options?

[`ICaptureOptions`](ICaptureOptions.md)

#### Returns

`Promise`\<[`TAutomationResult`](../type-aliases/TAutomationResult.md)\<[`ICaptureResult`](ICaptureResult.md)\>\>

***

### formId

> **formId**: `string`

Defined in: lib/automation/types.ts:216

***

### isActive

> **isActive**: () => `boolean`

Defined in: lib/automation/types.ts:218

#### Returns

`boolean`

***

### signal

> **signal**: `AbortSignal`

Defined in: lib/automation/types.ts:217

***

### snapshot

> **snapshot**: () => [`TAutomationResult`](../type-aliases/TAutomationResult.md)\<[`ISnapshotResult`](ISnapshotResult.md)\>

Defined in: lib/automation/types.ts:219

#### Returns

[`TAutomationResult`](../type-aliases/TAutomationResult.md)\<[`ISnapshotResult`](ISnapshotResult.md)\>

***

### stop

> **stop**: () => `void`

Defined in: lib/automation/types.ts:223

#### Returns

`void`

***

### taskId

> **taskId**: `string`

Defined in: lib/automation/types.ts:215

***

### waitFor

> **waitFor**: (`name`, `options?`) => `Promise`\<[`TAutomationResult`](../type-aliases/TAutomationResult.md)\<[`ISnapshotNode`](ISnapshotNode.md)\>\>

Defined in: lib/automation/types.ts:222

#### Parameters

##### name

`string`

##### options?

[`IWaitOptions`](IWaitOptions.md)

#### Returns

`Promise`\<[`TAutomationResult`](../type-aliases/TAutomationResult.md)\<[`ISnapshotNode`](ISnapshotNode.md)\>\>
