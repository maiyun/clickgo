[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/form](../index.md) / IShowPopOptions

# Interface: IShowPopOptions

Defined in: [lib/form/popup.ts:24](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/popup.ts#L24)

showPop 选项

## Properties

### autoPosition?

> `optional` **autoPosition?**: `boolean`

Defined in: [lib/form/popup.ts:30](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/popup.ts#L30)

是否随内容尺寸更新位置

***

### autoScroll?

> `optional` **autoScroll?**: `boolean`

Defined in: [lib/form/popup.ts:32](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/popup.ts#L32)

是否随原元素位置更新

***

### flow?

> `optional` **flow?**: `boolean`

Defined in: [lib/form/popup.ts:34](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/popup.ts#L34)

默认加入 pop 流，为 false 时不会随全局点击自动隐藏

***

### null?

> `optional` **null?**: `boolean`

Defined in: [lib/form/popup.ts:28](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/popup.ts#L28)

为 true 时 pop 为空也会记录触发元素

***

### overflow?

> `optional` **overflow?**: `"auto"` \| `"visible"`

Defined in: [lib/form/popup.ts:36](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/popup.ts#L36)

滚动内容默认 auto；带外部箭头的提示框使用 visible

***

### size?

> `optional` **size?**: `object`

Defined in: [lib/form/popup.ts:26](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/popup.ts#L26)

自定义宽高

#### height?

> `optional` **height?**: `number`

#### width?

> `optional` **width?**: `number`

***

### way?

> `optional` **way?**: `"click"` \| `"normal"` \| `"hover"`

Defined in: [lib/form/popup.ts:38](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/popup.ts#L38)

展示托管方式
