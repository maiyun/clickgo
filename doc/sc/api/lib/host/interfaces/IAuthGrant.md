[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/host](../index.md) / IAuthGrant

# Interface: IAuthGrant

Defined in: [lib/host/types.ts:230](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L230)

宿主按可信 ctx.appId 签发的应用专属授权凭据（交由业务后端换取自有会话）

## Properties

### code?

> `optional` **code?**: `string`

Defined in: [lib/host/types.ts:234](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L234)

一次性授权码（推荐交业务后端校验换取应用自有会话）

***

### expiresAt?

> `optional` **expiresAt?**: `number`

Defined in: [lib/host/types.ts:238](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L238)

凭据过期时间戳（毫秒）

***

### extra?

> `optional` **extra?**: `Record`\<`string`, `any`\>

Defined in: [lib/host/types.ts:242](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L242)

额外字段

***

### provider

> **provider**: `string`

Defined in: [lib/host/types.ts:232](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L232)

身份体系标识

***

### session?

> `optional` **session?**: [`IAuthSession`](IAuthSession.md)

Defined in: [lib/host/types.ts:240](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L240)

授权完成后的最新会话状态

***

### token?

> `optional` **token?**: `string`

Defined in: [lib/host/types.ts:236](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L236)

应用专属短期令牌（不得为宿主主站令牌）
