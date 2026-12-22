[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/theme](../index.md) / setMain

# Function: setMain()

> **setMain**(`color?`, `hue?`, `current?`): `void`

Defined in: [lib/theme.ts:341](https://github.com/maiyun/clickgo/blob/master/dist/lib/theme.ts#L341)

设置主色；独占宿主下作用于全局，多任务桌面宿主（task-only）下普通任务调用仅作用于本任务

## Parameters

### color?

`string`

如 oklch(.7 .2 43)，留空为还原

### hue?

`number`

主色的 hue 值，留空为还原

### current?

[`TCurrent`](../../core/type-aliases/TCurrent.md) \| `null`

可选调用任务，供 task-only 宿主隔离作用域

## Returns

`void`
