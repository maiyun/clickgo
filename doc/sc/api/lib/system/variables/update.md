[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/system](../index.md) / update

# Variable: update

> `const` **update**: `object`

Defined in: [lib/system.ts:80](https://github.com/maiyun/clickgo/blob/master/dist/lib/system.ts#L80)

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

### prompt

> **prompt**: (`current`, `options`) => `Promise`\<[`TUpdatePromptResult`](../type-aliases/TUpdatePromptResult.md)\> = `promptUpdate`

统一的跨宿主更新检测、下载进度、安装确认与失败恢复交互流程（内置 16 语种文案）

#### Parameters

##### current

[`AbstractForm`](../../form/classes/AbstractForm.md)

发起更新检查的业务 Form

##### options?

[`IUpdatePromptOptions`](../interfaces/IUpdatePromptOptions.md) = `{}`

静默模式、安装前未保存钩子与状态栏回调

#### Returns

`Promise`\<[`TUpdatePromptResult`](../type-aliases/TUpdatePromptResult.md)\>

本次更新流程结束结果
