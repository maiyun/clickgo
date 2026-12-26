[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/sound](../index.md) / playTone

# Function: playTone()

> **playTone**(`notes`, `options?`): `boolean`

Defined in: [lib/sound.ts:476](https://github.com/maiyun/clickgo/blob/master/dist/lib/sound.ts#L476)

播放自定义柔和音符、和弦或音符序列，受全局 sound.volume 约束

## Parameters

### notes

[`ISoundNote`](../interfaces/ISoundNote.md) \| readonly [`ISoundNote`](../interfaces/ISoundNote.md)[]

单个音符/和弦对象或其数组

### options?

[`ISoundPlayOptions`](../interfaces/ISoundPlayOptions.md) = `{}`

可选相对音量、低通截止频率与打断配置

## Returns

`boolean`

已受理并尝试播放返回 true；静音、音符无效或环境不支持返回 false
