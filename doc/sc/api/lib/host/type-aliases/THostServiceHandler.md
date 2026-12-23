[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/host](../index.md) / THostServiceHandler

# Type Alias: THostServiceHandler

> **THostServiceHandler** = (`ctx`, `action`, `payload?`) => `any` \| `Promise`\<`any`\>

Defined in: [lib/host/types.ts:254](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L254)

宿主自定义扩展服务处理器（由框架自动注入可信 ctx，业务不可伪造 appId）

## Parameters

### ctx

[`IHostContext`](../interfaces/IHostContext.md)

### action

`string`

### payload?

`Record`\<`string`, `any`\>

## Returns

`any` \| `Promise`\<`any`\>
