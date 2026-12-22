[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/host](../index.md) / IPermissionDriver

# Interface: IPermissionDriver

Defined in: lib/host/types.ts:165

权限审批驱动（供 WebOS / 自定义宿主接管弹窗）

## Methods

### approve()

> **approve**(`ctx`, `permissions`, `highRisk`): `Promise`\<`boolean`\>

Defined in: lib/host/types.ts:166

#### Parameters

##### ctx

[`IHostContext`](IHostContext.md)

##### permissions

`string`[]

##### highRisk

`boolean`

#### Returns

`Promise`\<`boolean`\>
