[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/theme](../index.md) / setGlobal

# Function: setGlobal()

> **setGlobal**(`theme`, `current?`): `Promise`\<`number`\>

Defined in: [lib/theme.ts:260](https://github.com/maiyun/clickgo/blob/master/dist/lib/theme.ts#L260)

将 cgt 主题设置到全局所有任务；多任务桌面宿主（task-only）下普通任务调用自动降级为仅对本任务生效

## Parameters

### theme

`string` \| [`ITheme`](../interfaces/ITheme.md)

主题对象或主题路径（不带 .cgt）

### current?

[`TCurrent`](../../core/type-aliases/TCurrent.md) \| `null`

如果要读包内对象或由任务调用，则传入当前任务

## Returns

`Promise`\<`number`\>
