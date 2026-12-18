[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/native](../index.md) / requestPermission

# Function: requestPermission()

> **requestPermission**(`current`, `rules`, `reason?`): `Promise`\<\{ `approved`: `boolean`; `granted?`: [`TPermissionRule`](../type-aliases/TPermissionRule.md)[]; \} \| `null`\>

Defined in: [lib/native.ts:585](https://github.com/maiyun/clickgo/blob/master/dist/lib/native.ts#L585)

弹窗向用户动态申请额外权限

## Parameters

### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

### rules

[`TPermissionRule`](../type-aliases/TPermissionRule.md)[]

### reason?

`string`

## Returns

`Promise`\<\{ `approved`: `boolean`; `granted?`: [`TPermissionRule`](../type-aliases/TPermissionRule.md)[]; \} \| `null`\>
