[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/host](../index.md) / auth

# Variable: auth

> `const` **auth**: `object`

Defined in: [lib/host.ts:276](https://github.com/maiyun/clickgo/blob/master/dist/lib/host.ts#L276)

宿主统一身份入口（独立网页与 Native 默认未注册，WebOS 等平台宿主可通过 host.register({ auth }) 接入）

## Type Declaration

### getProvider

> **getProvider**: () => `string`

返回当前宿主声明的身份体系标识（未接入时返回空串）

#### Returns

`string`

### getSession

> **getSession**: (`current`) => `Promise`\<[`IAuthSession`](../interfaces/IAuthSession.md) \| `null`\>

读取当前宿主非敏感登录态（宿主未接入或任务无效返回 null）

#### Parameters

##### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

#### Returns

`Promise`\<[`IAuthSession`](../interfaces/IAuthSession.md) \| `null`\>

### notifyChanged

> **notifyChanged**: (`current`, `session`) => `Promise`\<`boolean`\>

宿主在登录/登出/切换账号后调用（仅允许 sysId），向全部运行中的应用广播 onAuthChanged

#### Parameters

##### current

`string`

##### session

[`IAuthSession`](../interfaces/IAuthSession.md)

#### Returns

`Promise`\<`boolean`\>

### request

> **request**: (`current`, `options`) => `Promise`\<[`IAuthGrant`](../interfaces/IAuthGrant.md) \| `null`\>

向宿主申请按可信 appId 签发的应用级授权凭据（未登录时可由宿主弹出统一登录窗）

#### Parameters

##### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

##### options?

[`IAuthRequestOptions`](../interfaces/IAuthRequestOptions.md) = `{}`

#### Returns

`Promise`\<[`IAuthGrant`](../interfaces/IAuthGrant.md) \| `null`\>
