[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/host](../index.md) / IAuthRequestOptions

# Interface: IAuthRequestOptions

Defined in: [lib/host/types.ts:220](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L220)

业务向宿主请求应用级授权凭据的参数

## Properties

### interactive?

> `optional` **interactive?**: `boolean`

Defined in: [lib/host/types.ts:222](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L222)

宿主未登录时是否允许弹出统一登录窗，默认 true

***

### params?

> `optional` **params?**: `Record`\<`string`, `any`\>

Defined in: [lib/host/types.ts:226](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L226)

可选自定义参数（如受众 audience、state）

***

### scopes?

> `optional` **scopes?**: `string`[]

Defined in: [lib/host/types.ts:224](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L224)

可选申请权限范围
