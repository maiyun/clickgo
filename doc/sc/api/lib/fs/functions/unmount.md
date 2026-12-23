[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/fs](../index.md) / unmount

# Function: unmount()

> **unmount**(`name`, `current?`): `Promise`\<`boolean`\>

Defined in: [lib/fs.ts:136](https://github.com/maiyun/clickgo/blob/master/dist/lib/fs.ts#L136)

卸载 mounted（系统级 sysId 调用时静默卸载，普通调用弹出确认）

## Parameters

### name

`string`

目录名

### current?

[`TCurrent`](../../core/type-aliases/TCurrent.md)

可选调用方；传入 sysId 时免确认直接卸载（用于 WebOS 切换账号或登出时重置挂载）

## Returns

`Promise`\<`boolean`\>
