[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/native](../index.md) / registerChildSession

# Function: registerChildSession()

> **registerChildSession**(`current`, `taskId`, `appId`, `permissions?`): `Promise`\<[`IRegisteredSession`](../interfaces/IRegisteredSession.md) \| `null`\>

Defined in: [lib/native.ts:334](https://github.com/maiyun/clickgo/blob/master/dist/lib/native.ts#L334)

派生一个受限子会话（需调用方持有 host.session.register 或 root 权限）

## Parameters

### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

调用任务

### taskId

`string`

子任务 ID

### appId

`string`

子应用 ID

### permissions?

[`TPermissionRule`](../type-aliases/TPermissionRule.md)[] = `[]`

子会话申请的权限规则列表

## Returns

`Promise`\<[`IRegisteredSession`](../interfaces/IRegisteredSession.md) \| `null`\>

注册后的会话快照；失败抛出宿主错误或返回 null
