[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/native](../index.md) / checkUpdates

# Function: checkUpdates()

> **checkUpdates**(`current`): `Promise`\<`false` \| [`IUpdateState`](../../host/interfaces/IUpdateState.md) \| `null`\>

Defined in: [lib/native/update.ts:12](https://github.com/maiyun/clickgo/blob/master/dist/lib/native/update.ts#L12)

检测软件更新，宿主须在 manifest.json 启用 update 并配置受信任的更新清单地址

## Parameters

### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

当前 App 或窗体，要求 root 权限

## Returns

`Promise`\<`false` \| [`IUpdateState`](../../host/interfaces/IUpdateState.md) \| `null`\>

检测状态；开发/便携/未启用返回 disabled，无权限为 false，网页/旧宿主为 null
