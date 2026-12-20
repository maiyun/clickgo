[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/sound](../index.md) / play

# Function: play()

> **play**(`preset`, `options?`): `boolean`

Defined in: [lib/sound.ts:368](https://github.com/maiyun/clickgo/blob/master/dist/lib/sound.ts#L368)

播放框架内置声音预设

## Parameters

### preset

[`TSoundPreset`](../type-aliases/TSoundPreset.md)

预设名：warning（系统级警告）、blocked（禁止操作）、bubble（气泡提示）、brand（ClickGo 品牌音乐）

### options?

[`ISoundPlayOptions`](../interfaces/ISoundPlayOptions.md) = `{}`

可选相对音量、滤波和打断配置

## Returns

`boolean`

已受理并尝试播放返回 true；静音、冷却中、预设无效或环境不支持返回 false
