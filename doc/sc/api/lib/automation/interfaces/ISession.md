[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/automation](../index.md) / ISession

# Interface: ISession

Defined in: [lib/automation/types.ts:297](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L297)

可视化自动化会话句柄

## Properties

### act

> **act**: [`ISessionAct`](ISessionAct.md)

Defined in: [lib/automation/types.ts:303](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L303)

***

### formId

> `readonly` **formId**: `string`

Defined in: [lib/automation/types.ts:299](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L299)

***

### signal

> `readonly` **signal**: `AbortSignal`

Defined in: [lib/automation/types.ts:300](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L300)

***

### taskId

> `readonly` **taskId**: `string`

Defined in: [lib/automation/types.ts:298](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L298)

## Methods

### capture()

> **capture**(`options?`): `Promise`\<[`TAutomationResult`](../type-aliases/TAutomationResult.md)\<[`ICaptureResult`](ICaptureResult.md)\>\>

Defined in: [lib/automation/types.ts:304](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L304)

#### Parameters

##### options?

[`ICaptureOptions`](ICaptureOptions.md)

#### Returns

`Promise`\<[`TAutomationResult`](../type-aliases/TAutomationResult.md)\<[`ICaptureResult`](ICaptureResult.md)\>\>

***

### isActive()

> **isActive**(): `boolean`

Defined in: [lib/automation/types.ts:301](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L301)

#### Returns

`boolean`

***

### snapshot()

> **snapshot**(): [`TAutomationResult`](../type-aliases/TAutomationResult.md)\<[`ISnapshotResult`](ISnapshotResult.md)\>

Defined in: [lib/automation/types.ts:302](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L302)

#### Returns

[`TAutomationResult`](../type-aliases/TAutomationResult.md)\<[`ISnapshotResult`](ISnapshotResult.md)\>

***

### stop()

> **stop**(): `void`

Defined in: [lib/automation/types.ts:306](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L306)

#### Returns

`void`

***

### waitFor()

> **waitFor**(`name`, `options?`): `Promise`\<[`TAutomationResult`](../type-aliases/TAutomationResult.md)\<[`ISnapshotNode`](ISnapshotNode.md)\>\>

Defined in: [lib/automation/types.ts:305](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L305)

#### Parameters

##### name

`string`

##### options?

[`IWaitOptions`](IWaitOptions.md)

#### Returns

`Promise`\<[`TAutomationResult`](../type-aliases/TAutomationResult.md)\<[`ISnapshotNode`](ISnapshotNode.md)\>\>
