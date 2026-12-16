[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/form](../index.md) / showPop

# Function: showPop()

> **showPop**(`el`, `pop`, `direction`, `opt?`): `void`

Defined in: [lib/form/popup.ts:108](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/popup.ts#L108)

获取 pop 显示出来的坐标并报系统全局记录

## Parameters

### el

`HTMLElement` \| [`IVue`](../../core/interfaces/IVue.md)

响应的元素

### pop

`HTMLElement` \| [`IVue`](../../core/interfaces/IVue.md) \| `undefined`

要显示 pop 元素

### direction

`"v"` \| `PointerEvent` \| `"h"` \| `"t"` \| \{ `x`: `number`; `y`: `number`; \}

要显示方向（以 $el 为准的 h 水平 v 垂直 t 垂直水平居中）或坐标

### opt?

[`IShowPopOptions`](../interfaces/IShowPopOptions.md) = `{}`

显示选项

## Returns

`void`

无返回值
