[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/theme](../index.md) / applyMode

# Function: applyMode()

> **applyMode**(`current`, `mode`, `themes?`): `Promise`\<`number`\>

Defined in: [lib/theme.ts:266](https://github.com/maiyun/clickgo/blob/master/dist/lib/theme.ts#L266)

按系统/亮色/暗色语义应用主题，自动适配独占宿主与 WebOS 多应用宿主

## Parameters

### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

当前任务或窗体

### mode

[`TThemeMode`](../type-aliases/TThemeMode.md)

主题模式：system（跟随系统）、light 或 dark

### themes?

[`IThemeModeTargets`](../interfaces/IThemeModeTargets.md) = `{}`

应用在亮/暗模式下的目标主题对象或路径（不带 .cgt）；传 null 表示默认无主题包基础皮肤

## Returns

`Promise`\<`number`\>

1 成功，0 路径未找到或无效，-1 文件内容无效，-2 解析失败
