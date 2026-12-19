[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/control](../index.md) / IObjviewerGroup

# Interface: IObjviewerGroup

Defined in: [lib/control.ts:1805](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1805)

分区容器声明，由 objviewer 统一按所属节点计算边界并绘制底板

## Properties

### collapsed?

> `optional` **collapsed?**: `boolean`

Defined in: [lib/control.ts:1819](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1819)

是否折叠，折叠时仅显示分区头摘要并隐藏内部节点

***

### columns?

> `optional` **columns?**: `number`

Defined in: [lib/control.ts:1817](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1817)

分区内部自动网格的最大列数，缺省时按子节点数自动计算，限制为 1–8

***

### description?

> `optional` **description?**: `string`

Defined in: [lib/control.ts:1811](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1811)

分区标题旁的简短说明，如节点数或地域

***

### disabled?

> `optional` **disabled?**: `boolean`

Defined in: [lib/control.ts:1821](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1821)

是否禁止选择该分区，默认 false

***

### id

> **id**: `string`

Defined in: [lib/control.ts:1807](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1807)

稳定唯一的分区 ID，与节点 ID 共享选择、聚焦与连线引用空间

***

### label?

> `optional` **label?**: `string`

Defined in: [lib/control.ts:1809](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1809)

分区标题，空时显示 id

***

### status?

> `optional` **status?**: [`TObjviewerStatus`](../type-aliases/TObjviewerStatus.md)

Defined in: [lib/control.ts:1813](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1813)

分区语义状态，默认 default

***

### statusLabel?

> `optional` **statusLabel?**: `string`

Defined in: [lib/control.ts:1815](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1815)

覆盖默认状态文案
