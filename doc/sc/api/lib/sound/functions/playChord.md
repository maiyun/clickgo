[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/sound](../index.md) / playChord

# Function: playChord()

> **playChord**(`pitches`, `options?`): `boolean`

Defined in: [lib/sound.ts:388](https://github.com/maiyun/clickgo/blob/master/dist/lib/sound.ts#L388)

快捷播放和弦或柔和扫弦类和弦，自动按声部数量均衡增益防削波

## Parameters

### pitches

readonly [`TSoundPitch`](../type-aliases/TSoundPitch.md)[]

和弦音高数组（支持 Hz 数值或标准音名，如 ['C5', 'E5', 'G5', 'B5']）

### options?

[`ISoundChordOptions`](../interfaces/ISoundChordOptions.md) = `{}`

可选时长、扫弦间隔 strum、波形、微失谐与音量选项

## Returns

`boolean`

已受理并尝试播放返回 true；静音、音高无效或环境不支持返回 false
