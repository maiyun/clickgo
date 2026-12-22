[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/native](../index.md) / ext

# Variable: ext

> `const` **ext**: `object`

Defined in: [lib/native.ts:1024](https://github.com/maiyun/clickgo/blob/master/dist/lib/native.ts#L1024)

开发者自定义 Rust 扩展命令调用入口（ext.<namespace>.<action>）

## Type Declaration

### invoke

> **invoke**: (`current`, `command`, `payload`) => `Promise`\<`any`\>

#### Parameters

##### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

##### command

`string`

##### payload?

`Record`\<`string`, `any`\> = `{}`

#### Returns

`Promise`\<`any`\>
