[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/native](../index.md) / getSession

# Function: getSession()

> **getSession**(`current`): `Omit`\<[`IRegisteredSession`](../interfaces/IRegisteredSession.md), `"sessionToken"`\> \| `null`

Defined in: [lib/native.ts:359](https://github.com/maiyun/clickgo/blob/master/dist/lib/native.ts#L359)

读取指定任务已注册的宿主会话信息（不含令牌原文）

## Parameters

### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

任务或窗体

## Returns

`Omit`\<[`IRegisteredSession`](../interfaces/IRegisteredSession.md), `"sessionToken"`\> \| `null`

会话元数据；未注册时返回 null
