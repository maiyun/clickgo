[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/tool](../index.md) / IDraftOptions

# Interface: IDraftOptions\<T\>

Defined in: lib/tool/draft.ts:12

草稿比对选项

## Type Parameters

### T

`T`

## Properties

### equals?

> `optional` **equals?**: (`current`, `snapshot`) => `boolean`

Defined in: lib/tool/draft.ts:16

自定义相等判定，返回 true 表示与快照一致（未改动）

#### Parameters

##### current

`T`

##### snapshot

`T`

#### Returns

`boolean`

***

### ignore?

> `optional` **ignore?**: readonly keyof `T` & `string`[]

Defined in: lib/tool/draft.ts:14

顶层对象中不计入脏状态的字段名（如界面临时筛选/展开状态）
