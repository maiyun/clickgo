[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/sound](../index.md) / ISoundNote

# Interface: ISoundNote

Defined in: lib/sound.ts:29

单个合成音符配置

## Properties

### attack?

> `optional` **attack?**: `number`

Defined in: lib/sound.ts:43

淡入时长（秒），默认 0.012

***

### delay?

> `optional` **delay?**: `number`

Defined in: lib/sound.ts:35

相对本次播放起点的延迟（秒），默认 0

***

### duration

> **duration**: `number`

Defined in: lib/sound.ts:37

持续时间（秒，须大于 0）

***

### frequency

> **frequency**: `number`

Defined in: lib/sound.ts:31

起始频率（Hz，范围 20 - 20000）

***

### frequencyEnd?

> `optional` **frequencyEnd?**: `number`

Defined in: lib/sound.ts:33

可选结束频率（Hz），用于平滑滑音

***

### gain?

> `optional` **gain?**: `number`

Defined in: lib/sound.ts:39

单音相对增益（0 - 1），默认 0.5

***

### release?

> `optional` **release?**: `number`

Defined in: lib/sound.ts:45

淡出时长（秒），未指定时按 duration 自动柔化

***

### wave?

> `optional` **wave?**: [`TSoundWave`](../type-aliases/TSoundWave.md)

Defined in: lib/sound.ts:41

波形类型，默认 sine
