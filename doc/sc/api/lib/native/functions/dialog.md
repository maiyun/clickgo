[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/native](../index.md) / dialog

# Function: dialog()

> **dialog**(`options?`, `current?`): `Promise`\<`number`\>

Defined in: [lib/native.ts:866](https://github.com/maiyun/clickgo/blob/master/dist/lib/native.ts#L866)

弹出操作系统原生消息框，返回点击按钮索引（0=确认/主按钮，1=取消/次按钮）

## Parameters

### options?

`string` \| \{ `buttons?`: `string`[]; `detail?`: `string`; `message?`: `string`; `title?`: `string`; `type?`: `"error"` \| `"info"` \| `"warning"` \| `"question"`; \}

### current?

[`TCurrent`](../../core/type-aliases/TCurrent.md) = `sysId`

## Returns

`Promise`\<`number`\>
