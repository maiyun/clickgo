[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/system](../index.md) / autostart

# Variable: autostart

> `const` **autostart**: `object`

Defined in: [lib/system.ts:120](https://github.com/maiyun/clickgo/blob/master/dist/lib/system.ts#L120)

跨宿主自启设置（Native 为系统开机自启，WebOS 可接管为登录桌面后自动启动）

## Type Declaration

### get

> **get**: (`current`) => `Promise`\<`boolean`\>

#### Parameters

##### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

#### Returns

`Promise`\<`boolean`\>

### set

> **set**: (`current`, `enabled`) => `Promise`\<`boolean`\>

#### Parameters

##### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

##### enabled

`boolean`

#### Returns

`Promise`\<`boolean`\>
