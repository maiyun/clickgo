[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/native](../index.md) / invokeUpdate

# Function: invokeUpdate()

> **invokeUpdate**(`current`, `action`): `Promise`\<`false` \| [`IUpdateState`](../../host/interfaces/IUpdateState.md) \| `null`\>

Defined in: [lib/native.ts:1070](https://github.com/maiyun/clickgo/blob/master/dist/lib/native.ts#L1070)

软件更新动作入口（要求 root 权限，走宿主 update.* 协议）

## Parameters

### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

### action

`"check"` \| `"download"` \| `"install"` \| `"state"`

## Returns

`Promise`\<`false` \| [`IUpdateState`](../../host/interfaces/IUpdateState.md) \| `null`\>
