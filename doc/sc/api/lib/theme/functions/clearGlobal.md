[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/theme](../index.md) / clearGlobal

# Function: clearGlobal()

> **clearGlobal**(`current?`): `Promise`\<`void`\>

Defined in: [lib/theme.ts:351](https://github.com/maiyun/clickgo/blob/master/dist/lib/theme.ts#L351)

清除全局主题；多任务桌面宿主（task-only）下仅允许系统级调用

## Parameters

### current?

[`TCurrent`](../../core/type-aliases/TCurrent.md) \| `null`

可选调用方；task-only 模式下非 sysId 调用自动降级为清除本任务自定主题

## Returns

`Promise`\<`void`\>
