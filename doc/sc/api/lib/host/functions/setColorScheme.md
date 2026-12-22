[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/host](../index.md) / setColorScheme

# Function: setColorScheme()

> **setColorScheme**(`current`, `scheme`): `boolean`

Defined in: [lib/host.ts:133](https://github.com/maiyun/clickgo/blob/master/dist/lib/host.ts#L133)

设置宿主亮暗色策略，同步驱动 clickgo.dom.is.dark（WebOS 切换主题时调用，让跟随系统的应用同步变色）

## Parameters

### current

`string`

仅允许系统级 sysId 调用

### scheme

[`TColorScheme`](../type-aliases/TColorScheme.md)

system 跟随真实 OS/浏览器，light/dark 固定为宿主当前明暗态

## Returns

`boolean`

是否设置成功
