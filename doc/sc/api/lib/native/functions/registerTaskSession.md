[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/native](../index.md) / registerTaskSession

# Function: registerTaskSession()

> **registerTaskSession**(`current`, `taskId`, `appId`, `permissions?`): `Promise`\<[`IRegisteredSession`](../interfaces/IRegisteredSession.md) \| `null`\>

Defined in: [lib/native.ts:355](https://github.com/maiyun/clickgo/blob/master/dist/lib/native.ts#L355)

为新启动的 ClickGo 任务向 Rust 宿主注册隔离会话

## Parameters

### current

`string`

仅支持 sysId

### taskId

`string`

任务 ID

### appId

`string`

应用固定 ID

### permissions?

[`TPermissionRule`](../type-aliases/TPermissionRule.md)[] = `[]`

申请的权限规则列表

## Returns

`Promise`\<[`IRegisteredSession`](../interfaces/IRegisteredSession.md) \| `null`\>

注册后的会话快照，非 Native 环境返回 null
