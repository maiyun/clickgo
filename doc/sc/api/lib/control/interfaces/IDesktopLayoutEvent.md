[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/control](../index.md) / IDesktopLayoutEvent

# Interface: IDesktopLayoutEvent

Defined in: [lib/control.ts:1403](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1403)

自动重排或用户拖动完成后的布局快照

## Properties

### detail

> **detail**: `object`

Defined in: [lib/control.ts:1404](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1404)

#### overflow

> **overflow**: `string`[]

#### positions

> **positions**: [`TDesktopPositions`](../type-aliases/TDesktopPositions.md)

#### preferredPositions

> **preferredPositions**: [`TDesktopPositions`](../type-aliases/TDesktopPositions.md)

持久化位置，窗口临时缩小时不被覆盖

#### reason

> **reason**: [`TDesktopLayoutReason`](../type-aliases/TDesktopLayoutReason.md)
