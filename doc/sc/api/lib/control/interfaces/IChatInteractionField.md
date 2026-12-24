[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/control](../index.md) / IChatInteractionField

# Interface: IChatInteractionField

Defined in: [lib/control.ts:2136](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2136)

聊天底部内联交互卡片的单个输入或选择字段

## Properties

### allowCustom?

> `optional` **allowCustom?**: `boolean`

Defined in: [lib/control.ts:2148](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2148)

单选或多选是否附带“其他”自定义文本输入

***

### defaultValue?

> `optional` **defaultValue?**: `string` \| `string`[]

Defined in: [lib/control.ts:2154](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2154)

默认值（单选/文本为 string，多选为 string[]）

***

### desc?

> `optional` **desc?**: `string`

Defined in: [lib/control.ts:2144](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2144)

可选辅助说明

***

### key

> **key**: `string`

Defined in: [lib/control.ts:2138](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2138)

字段提交键

***

### label

> **label**: `string`

Defined in: [lib/control.ts:2140](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2140)

问题或字段标题

***

### options?

> `optional` **options?**: [`IChatInteractionOption`](IChatInteractionOption.md)[]

Defined in: [lib/control.ts:2146](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2146)

单选或多选候选列表

***

### placeholder?

> `optional` **placeholder?**: `string`

Defined in: [lib/control.ts:2150](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2150)

输入框或自定义项占位提示

***

### required?

> `optional` **required?**: `boolean`

Defined in: [lib/control.ts:2152](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2152)

是否必填，默认 false

***

### type

> **type**: `"textarea"` \| `"text"` \| `"radio"` \| `"checkbox"`

Defined in: [lib/control.ts:2142](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2142)

控件形态：radio 单选、checkbox 多选、text 单行文本、textarea 多行文本
