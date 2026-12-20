[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/sound](../index.md) / noteToFrequency

# Function: noteToFrequency()

> **noteToFrequency**(`pitch`): `number` \| `null`

Defined in: [lib/sound.ts:238](https://github.com/maiyun/clickgo/blob/master/dist/lib/sound.ts#L238)

将频率（Hz）或标准音名（如 C5、F#4、Bb4）解析为有效频率

## Parameters

### pitch

[`TSoundPitch`](../type-aliases/TSoundPitch.md)

频率数值或标准音名

## Returns

`number` \| `null`

20 - 20000 Hz 范围内的频率值；无效返回 null
