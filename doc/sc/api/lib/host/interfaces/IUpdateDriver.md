[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/host](../index.md) / IUpdateDriver

# Interface: IUpdateDriver

Defined in: [lib/host/types.ts:280](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L280)

跨宿主应用更新驱动（Native 自动桥接 Rust 更新器，独立网页默认内置读取 latest.json，WebOS 可按需覆写）

## Methods

### check()

> **check**(`ctx`): `Promise`\<`false` \| [`IUpdateState`](IUpdateState.md) \| `null`\>

Defined in: [lib/host/types.ts:281](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L281)

#### Parameters

##### ctx

[`IHostContext`](IHostContext.md)

#### Returns

`Promise`\<`false` \| [`IUpdateState`](IUpdateState.md) \| `null`\>

***

### download()

> **download**(`ctx`): `Promise`\<`false` \| [`IUpdateState`](IUpdateState.md) \| `null`\>

Defined in: [lib/host/types.ts:282](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L282)

#### Parameters

##### ctx

[`IHostContext`](IHostContext.md)

#### Returns

`Promise`\<`false` \| [`IUpdateState`](IUpdateState.md) \| `null`\>

***

### getState()

> **getState**(`ctx`): `Promise`\<`false` \| [`IUpdateState`](IUpdateState.md) \| `null`\>

Defined in: [lib/host/types.ts:284](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L284)

#### Parameters

##### ctx

[`IHostContext`](IHostContext.md)

#### Returns

`Promise`\<`false` \| [`IUpdateState`](IUpdateState.md) \| `null`\>

***

### install()

> **install**(`ctx`): `Promise`\<`false` \| [`IUpdateState`](IUpdateState.md) \| `null`\>

Defined in: [lib/host/types.ts:283](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L283)

#### Parameters

##### ctx

[`IHostContext`](IHostContext.md)

#### Returns

`Promise`\<`false` \| [`IUpdateState`](IUpdateState.md) \| `null`\>

***

### onState()?

> `optional` **onState**(`ctx`, `handler`, `formId?`): `void`

Defined in: [lib/host/types.ts:285](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L285)

#### Parameters

##### ctx

[`IHostContext`](IHostContext.md)

##### handler

(`state`) => `void` \| `Promise`\<`void`\>

##### formId?

`string`

#### Returns

`void`
