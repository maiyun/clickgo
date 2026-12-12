[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/control](../index.md) / IDesktopItem

# Interface: IDesktopItem

Defined in: [lib/control.ts:1319](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1319)

桌面图标；位置和选择使用稳定 ID，不依赖数据顺序

## Properties

### badge?

> `optional` **badge?**: `string`

Defined in: [lib/control.ts:1324](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1324)

图标角标：内置 'link'（快捷方式箭头）或图片 URL/Data URL

***

### badgePosition?

> `optional` **badgePosition?**: [`TIconBadgePosition`](../type-aliases/TIconBadgePosition.md)

Defined in: [lib/control.ts:1326](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1326)

单项角标位置，缺省沿用控件 badgePosition

***

### icon?

> `optional` **icon?**: `string`

Defined in: [lib/control.ts:1322](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1322)

***

### id

> **id**: `string`

Defined in: [lib/control.ts:1320](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1320)

***

### locked?

> `optional` **locked?**: `boolean`

Defined in: [lib/control.ts:1332](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1332)

禁止用户拖动；区域变化时仍可自动调整位置

***

### name

> **name**: `string`

Defined in: [lib/control.ts:1321](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1321)

***

### path?

> `optional` **path?**: `string`

Defined in: [lib/control.ts:1328](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1328)

通用文件拖拽路径，由应用解释和执行操作

***

### type?

> `optional` **type?**: `0` \| `1`

Defined in: [lib/control.ts:1330](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1330)

0: 文件夹，1: 文件
