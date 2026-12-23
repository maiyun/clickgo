[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/system](../index.md) / reload

# Function: reload()

> **reload**(`current`): `Promise`\<`boolean`\>

Defined in: [lib/system.ts:152](https://github.com/maiyun/clickgo/blob/master/dist/lib/system.ts#L152)

重载当前应用（独立网页默认刷新页面；WebOS 等多任务桌面仅在宿主注册 reload 驱动时重启单应用，绝不误刷整个桌面）

## Parameters

### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

当前任务或窗体

## Returns

`Promise`\<`boolean`\>

是否成功触发重载
