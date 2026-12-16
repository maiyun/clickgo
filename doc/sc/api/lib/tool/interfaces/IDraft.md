[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/tool](../index.md) / IDraft

# Interface: IDraft\<T\>

Defined in: [lib/tool/draft.ts:20](https://github.com/maiyun/clickgo/blob/master/dist/lib/tool/draft.ts#L20)

草稿对象（所有可变状态位于自身属性，兼容 ClickGo 窗体 clone 与 Vue 响应式）

## Type Parameters

### T

`T`

## Properties

### commit

> **commit**: (`this`, `value?`) => `T`

Defined in: [lib/tool/draft.ts:36](https://github.com/maiyun/clickgo/blob/master/dist/lib/tool/draft.ts#L36)

提交保存成功后同步基准快照（省略参数时以当前 data 为准）

#### Parameters

##### this

`IDraft`\<`T`\>

##### value?

`T`

#### Returns

`T`

***

### data

> **data**: `T`

Defined in: [lib/tool/draft.ts:22](https://github.com/maiyun/clickgo/blob/master/dist/lib/tool/draft.ts#L22)

当前可编辑数据，可直接绑定到控件 v-model

***

### discard

> **discard**: (`this`) => `T`

Defined in: [lib/tool/draft.ts:34](https://github.com/maiyun/clickgo/blob/master/dist/lib/tool/draft.ts#L34)

一键放弃未保存改动，将 data 恢复为基准快照的独立副本

#### Parameters

##### this

`IDraft`\<`T`\>

#### Returns

`T`

***

### equals?

> `optional` **equals?**: (`current`, `snapshot`) => `boolean`

Defined in: [lib/tool/draft.ts:28](https://github.com/maiyun/clickgo/blob/master/dist/lib/tool/draft.ts#L28)

可选自定义相等判定函数

#### Parameters

##### current

`T`

##### snapshot

`T`

#### Returns

`boolean`

***

### ignore

> **ignore**: `string`[]

Defined in: [lib/tool/draft.ts:26](https://github.com/maiyun/clickgo/blob/master/dist/lib/tool/draft.ts#L26)

顶层忽略比对的键列表

***

### init

> **init**: (`this`, `value`) => `T`

Defined in: [lib/tool/draft.ts:30](https://github.com/maiyun/clickgo/blob/master/dist/lib/tool/draft.ts#L30)

用指定数据重置当前值与基准快照（常用于接口加载完成后回填）

#### Parameters

##### this

`IDraft`\<`T`\>

##### value

`T`

#### Returns

`T`

***

### isDirty

> **isDirty**: (`this`, `current?`) => `boolean`

Defined in: [lib/tool/draft.ts:32](https://github.com/maiyun/clickgo/blob/master/dist/lib/tool/draft.ts#L32)

判断当前值（或传入值）相对基准快照是否存在未保存改动

#### Parameters

##### this

`IDraft`\<`T`\>

##### current?

`T`

#### Returns

`boolean`

***

### snapshot

> **snapshot**: `T`

Defined in: [lib/tool/draft.ts:24](https://github.com/maiyun/clickgo/blob/master/dist/lib/tool/draft.ts#L24)

最近一次初始化或保存后的基准快照
