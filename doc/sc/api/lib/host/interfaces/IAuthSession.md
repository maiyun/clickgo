[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/host](../index.md) / IAuthSession

# Interface: IAuthSession

Defined in: [lib/host/types.ts:200](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L200)

宿主身份基础会话（仅含非敏感用户状态，不得直接暴露宿主主站会话令牌）

## Properties

### avatar?

> `optional` **avatar?**: `string`

Defined in: [lib/host/types.ts:210](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L210)

用户头像地址

***

### extra?

> `optional` **extra?**: `Record`\<`string`, `any`\>

Defined in: [lib/host/types.ts:212](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L212)

额外非敏感资料

***

### loggedIn

> **loggedIn**: `boolean`

Defined in: [lib/host/types.ts:202](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L202)

当前宿主是否已登录

***

### name?

> `optional` **name?**: `string`

Defined in: [lib/host/types.ts:208](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L208)

用户显示名称

***

### provider

> **provider**: `string`

Defined in: [lib/host/types.ts:204](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L204)

身份体系标识（如 'byterun' / 'maiyun'），供业务确认是否匹配自身账号体系

***

### uid?

> `optional` **uid?**: `string`

Defined in: [lib/host/types.ts:206](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L206)

用户唯一标识（未登录时可缺省）
