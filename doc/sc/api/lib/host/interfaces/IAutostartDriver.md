[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/host](../index.md) / IAutostartDriver

# Interface: IAutostartDriver

Defined in: [lib/host/types.ts:289](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L289)

跨宿主自启驱动（Native 为开机自启，WebOS 可接管为登录桌面后自动启动）

## Methods

### get()

> **get**(`ctx`): `Promise`\<`boolean`\>

Defined in: [lib/host/types.ts:290](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L290)

#### Parameters

##### ctx

[`IHostContext`](IHostContext.md)

#### Returns

`Promise`\<`boolean`\>

***

### set()

> **set**(`ctx`, `enabled`): `Promise`\<`boolean`\>

Defined in: [lib/host/types.ts:291](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L291)

#### Parameters

##### ctx

[`IHostContext`](IHostContext.md)

##### enabled

`boolean`

#### Returns

`Promise`\<`boolean`\>
