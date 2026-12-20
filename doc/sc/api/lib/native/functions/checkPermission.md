[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/native](../index.md) / checkPermission

# Function: checkPermission()

> **checkPermission**(`current`, `payload`): `Promise`\<\{ `allowed`: `boolean`; `error?`: \{ `code`: `string`; `message`: `string`; \}; \} \| `null`\>

Defined in: [lib/native.ts:590](https://github.com/maiyun/clickgo/blob/master/dist/lib/native.ts#L590)

校验当前会话是否拥有某权限或资源范围

## Parameters

### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

### payload

#### action

`string`

#### host?

`string`

#### path?

`string`

#### resource?

`string`

#### url?

`string`

## Returns

`Promise`\<\{ `allowed`: `boolean`; `error?`: \{ `code`: `string`; `message`: `string`; \}; \} \| `null`\>
