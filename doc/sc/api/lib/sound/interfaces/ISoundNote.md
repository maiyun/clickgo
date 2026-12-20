[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/sound](../index.md) / ISoundNote

# Interface: ISoundNote

Defined in: [lib/sound.ts:32](https://github.com/maiyun/clickgo/blob/master/dist/lib/sound.ts#L32)

单个合成音符或和弦配置

## Properties

### attack?

> `optional` **attack?**: `number`

Defined in: [lib/sound.ts:46](https://github.com/maiyun/clickgo/blob/master/dist/lib/sound.ts#L46)

淡入时长（秒），默认 0.012

***

### delay?

> `optional` **delay?**: `number`

Defined in: [lib/sound.ts:38](https://github.com/maiyun/clickgo/blob/master/dist/lib/sound.ts#L38)

相对本次播放起点的延迟（秒），默认 0

***

### detune?

> `optional` **detune?**: `number`

Defined in: [lib/sound.ts:52](https://github.com/maiyun/clickgo/blob/master/dist/lib/sound.ts#L52)

和弦声部间的微失谐范围（音分，0 - 25），轻微展宽声场与温暖度

***

### duration

> **duration**: `number`

Defined in: [lib/sound.ts:40](https://github.com/maiyun/clickgo/blob/master/dist/lib/sound.ts#L40)

持续时间（秒，须大于 0）

***

### frequency

> **frequency**: [`TSoundPitch`](../type-aliases/TSoundPitch.md) \| readonly [`TSoundPitch`](../type-aliases/TSoundPitch.md)[]

Defined in: [lib/sound.ts:34](https://github.com/maiyun/clickgo/blob/master/dist/lib/sound.ts#L34)

起始音高：单个频率/音名，或数组（同时发声组成和弦并自动做多声部增益均衡）

***

### frequencyEnd?

> `optional` **frequencyEnd?**: [`TSoundPitch`](../type-aliases/TSoundPitch.md) \| readonly [`TSoundPitch`](../type-aliases/TSoundPitch.md)[]

Defined in: [lib/sound.ts:36](https://github.com/maiyun/clickgo/blob/master/dist/lib/sound.ts#L36)

可选结束音高，用于平滑滑音（数组时按声部下标一一对应）

***

### gain?

> `optional` **gain?**: `number`

Defined in: [lib/sound.ts:42](https://github.com/maiyun/clickgo/blob/master/dist/lib/sound.ts#L42)

单音或整组和弦的相对增益（0 - 1），默认 0.5

***

### release?

> `optional` **release?**: `number`

Defined in: [lib/sound.ts:48](https://github.com/maiyun/clickgo/blob/master/dist/lib/sound.ts#L48)

淡出时长（秒），未指定时按 duration 自动柔化

***

### strum?

> `optional` **strum?**: `number`

Defined in: [lib/sound.ts:50](https://github.com/maiyun/clickgo/blob/master/dist/lib/sound.ts#L50)

和弦各声部依次错开的扫弦/琶音间隔（秒），0 为齐奏，建议 0.015 - 0.05 营造柔和类和弦感

***

### wave?

> `optional` **wave?**: [`TSoundWave`](../type-aliases/TSoundWave.md)

Defined in: [lib/sound.ts:44](https://github.com/maiyun/clickgo/blob/master/dist/lib/sound.ts#L44)

波形类型，默认 sine
