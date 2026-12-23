[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/system](../index.md) / clipboard

# Variable: clipboard

> `const` **clipboard**: `object`

Defined in: [lib/system.ts:33](https://github.com/maiyun/clickgo/blob/master/dist/lib/system.ts#L33)

跨宿主剪贴板读写（Native 走系统剪贴板，Web 走 Clipboard API，WebOS 可自定义）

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
