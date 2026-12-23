[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/system](../index.md) / update

# Variable: update

> `const` **update**: `object`

Defined in: [lib/system.ts:73](https://github.com/maiyun/clickgo/blob/master/dist/lib/system.ts#L73)

跨宿主软件/应用更新入口（Native 桥接 Rust 更新器，独立网页与 WebOS 可经 host.register({ update }) 接入）

## Type Declaration

### check

> **check**: (`current`) => `Promise`\<`false` \| [`IUpdateState`](../../host/interfaces/IUpdateState.md) \| `null`\>

#### Parameters

##### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

#### Returns

`Promise`\<`false` \| [`IUpdateState`](../../host/interfaces/IUpdateState.md) \| `null`\>

### download

> **download**: (`current`) => `Promise`\<`false` \| [`IUpdateState`](../../host/interfaces/IUpdateState.md) \| `null`\>

#### Parameters

##### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

#### Returns

`Promise`\<`false` \| [`IUpdateState`](../../host/interfaces/IUpdateState.md) \| `null`\>

### getState

> **getState**: (`current`) => `Promise`\<`false` \| [`IUpdateState`](../../host/interfaces/IUpdateState.md) \| `null`\>

#### Parameters

##### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

#### Returns

`Promise`\<`false` \| [`IUpdateState`](../../host/interfaces/IUpdateState.md) \| `null`\>

### install

> **install**: (`current`) => `Promise`\<`false` \| [`IUpdateState`](../../host/interfaces/IUpdateState.md) \| `null`\>

#### Parameters

##### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

#### Returns

`Promise`\<`false` \| [`IUpdateState`](../../host/interfaces/IUpdateState.md) \| `null`\>

### onState

> **onState**: (`current`, `handler`) => `void`

#### Parameters

##### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

##### handler

(`state`) => `void` \| `Promise`\<`void`\>

#### Returns

`void`
