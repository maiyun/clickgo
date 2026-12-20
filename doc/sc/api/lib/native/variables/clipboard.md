[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/native](../index.md) / clipboard

# Variable: clipboard

> `const` **clipboard**: `object`

Defined in: [lib/native.ts:857](https://github.com/maiyun/clickgo/blob/master/dist/lib/native.ts#L857)

系统剪贴板读写

## Type Declaration

### readText

> **readText**: (`current`) => `Promise`\<`string` \| `null`\>

#### Parameters

##### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

#### Returns

`Promise`\<`string` \| `null`\>

### writeText

> **writeText**: (`current`, `text`) => `Promise`\<`boolean`\>

#### Parameters

##### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

##### text

`string`

#### Returns

`Promise`\<`boolean`\>
