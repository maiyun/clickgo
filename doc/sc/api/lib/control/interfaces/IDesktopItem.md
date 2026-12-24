[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/control](../index.md) / IDesktopItem

# Interface: IDesktopItem

Defined in: [lib/control.ts:1465](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1465)

桌面图标；位置和选择使用稳定 ID，不依赖数据顺序

## Properties

### badge?

> `optional` **badge?**: `string`

Defined in: [lib/control.ts:1470](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1470)

图标角标：内置 'link'（快捷方式箭头）或图片 URL/Data URL

***

### badgePosition?

> `optional` **badgePosition?**: [`TIconBadgePosition`](../type-aliases/TIconBadgePosition.md)

Defined in: [lib/control.ts:1472](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1472)

单项角标位置，缺省沿用控件 badgePosition

***

### icon?

> `optional` **icon?**: `string`

Defined in: [lib/control.ts:1468](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1468)

***

### id

> **id**: `string`

Defined in: [lib/control.ts:1466](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1466)

***

### locked?

> `optional` **locked?**: `boolean`

Defined in: [lib/control.ts:1478](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1478)

禁止用户拖动；区域变化时仍可自动调整位置

***

### name

> **name**: `string`

Defined in: [lib/control.ts:1467](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1467)

***

### path?

> `optional` **path?**: `string`

Defined in: [lib/control.ts:1474](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1474)

通用文件拖拽路径，由应用解释和执行操作

***

### type?

> `optional` **type?**: `0` \| `1`

Defined in: [lib/control.ts:1476](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1476)

0: 文件夹，1: 文件
