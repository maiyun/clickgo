[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/host](../index.md) / invokeService

# Function: invokeService()

> **invokeService**\<`T`\>(`current`, `service`, `payload?`): `Promise`\<`T` \| `null`\>

Defined in: [lib/host.ts:371](https://github.com/maiyun/clickgo/blob/master/dist/lib/host.ts#L371)

调用宿主注册的自定义扩展服务（如 'maiyun.pay.checkout'），框架自动注入可信 ctx

## Type Parameters

### T

`T` = `any`

## Parameters

### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

当前任务或窗体

### service

`string`

服务调用名（支持已注册命名空间 + '.action' 或精确命名空间）

### payload?

`Record`\<`string`, `any`\>

可选请求载荷

## Returns

`Promise`\<`T` \| `null`\>

服务返回结果；未注册、任务无效或异常返回 null
