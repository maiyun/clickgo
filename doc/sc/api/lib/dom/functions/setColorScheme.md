[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/dom](../index.md) / setColorScheme

# Function: setColorScheme()

> **setColorScheme**(`current`, `scheme`): `boolean`

Defined in: [lib/dom.ts:2413](https://github.com/maiyun/clickgo/blob/master/dist/lib/dom.ts#L2413)

由宿主（如 WebOS）覆盖或恢复 ClickGo 系统亮暗态（驱动 dom.is.dark）

## Parameters

### current

`string`

仅允许系统级 sysId 调用

### scheme

`"system"` \| `"light"` \| `"dark"`

system 跟随真实 OS/浏览器，light/dark 强制指定宿主亮暗态

## Returns

`boolean`

是否设置成功
