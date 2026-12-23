[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/host](../index.md) / IClipboardDriver

# Interface: IClipboardDriver

Defined in: [lib/host/types.ts:155](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L155)

剪贴板驱动

## Methods

### readText()

> **readText**(`ctx`): `Promise`\<`string` \| `null`\>

Defined in: [lib/host/types.ts:156](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L156)

#### Parameters

##### ctx

[`IHostContext`](IHostContext.md)

#### Returns

`Promise`\<`string` \| `null`\>

***

### writeText()

> **writeText**(`ctx`, `text`): `Promise`\<`boolean`\>

Defined in: [lib/host/types.ts:157](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L157)

#### Parameters

##### ctx

[`IHostContext`](IHostContext.md)

##### text

`string`

#### Returns

`Promise`\<`boolean`\>
