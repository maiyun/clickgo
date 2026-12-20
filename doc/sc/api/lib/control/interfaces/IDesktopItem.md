[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/control](../index.md) / IDesktopItem

# Interface: IDesktopItem

Defined in: [lib/control.ts:1407](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1407)

桌面图标；位置和选择使用稳定 ID，不依赖数据顺序

## Properties

### badge?

> `optional` **badge?**: `string`

Defined in: [lib/control.ts:1412](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1412)

图标角标：内置 'link'（快捷方式箭头）或图片 URL/Data URL

***

### badgePosition?

> `optional` **badgePosition?**: [`TIconBadgePosition`](../type-aliases/TIconBadgePosition.md)

Defined in: [lib/control.ts:1414](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1414)

单项角标位置，缺省沿用控件 badgePosition

***

### icon?

> `optional` **icon?**: `string`

Defined in: [lib/control.ts:1410](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1410)

***

### id

> **id**: `string`

Defined in: [lib/control.ts:1408](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1408)

***

### locked?

> `optional` **locked?**: `boolean`

Defined in: [lib/control.ts:1420](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1420)

禁止用户拖动；区域变化时仍可自动调整位置

***

### name

> **name**: `string`

Defined in: [lib/control.ts:1409](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1409)

***

### path?

> `optional` **path?**: `string`

Defined in: [lib/control.ts:1416](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1416)

通用文件拖拽路径，由应用解释和执行操作

***

### type?

> `optional` **type?**: `0` \| `1`

Defined in: [lib/control.ts:1418](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1418)

0: 文件夹，1: 文件
