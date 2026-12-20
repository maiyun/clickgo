[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/sound](../index.md) / ISoundChordOptions

# Interface: ISoundChordOptions

Defined in: [lib/sound.ts:66](https://github.com/maiyun/clickgo/blob/master/dist/lib/sound.ts#L66)

和弦快捷播放选项

## Extends

- [`ISoundPlayOptions`](ISoundPlayOptions.md)

## Properties

### attack?

> `optional` **attack?**: `number`

Defined in: [lib/sound.ts:76](https://github.com/maiyun/clickgo/blob/master/dist/lib/sound.ts#L76)

淡入时长（秒），默认 0.015

***

### cutoff?

> `optional` **cutoff?**: `number`

Defined in: [lib/sound.ts:60](https://github.com/maiyun/clickgo/blob/master/dist/lib/sound.ts#L60)

低通滤波截止频率（Hz），用于柔化高频毛刺

#### Inherited from

[`ISoundPlayOptions`](ISoundPlayOptions.md).[`cutoff`](ISoundPlayOptions.md#cutoff)

***

### detune?

> `optional` **detune?**: `number`

Defined in: [lib/sound.ts:80](https://github.com/maiyun/clickgo/blob/master/dist/lib/sound.ts#L80)

声部间微失谐幅度（音分，0 - 25），默认 4

***

### duration?

> `optional` **duration?**: `number`

Defined in: [lib/sound.ts:68](https://github.com/maiyun/clickgo/blob/master/dist/lib/sound.ts#L68)

和弦持续时间（秒），默认 0.55

***

### gain?

> `optional` **gain?**: `number`

Defined in: [lib/sound.ts:74](https://github.com/maiyun/clickgo/blob/master/dist/lib/sound.ts#L74)

整体相对增益（0 - 1），内部会按声部数自动均衡防削波，默认 0.65

***

### interrupt?

> `optional` **interrupt?**: `boolean`

Defined in: [lib/sound.ts:62](https://github.com/maiyun/clickgo/blob/master/dist/lib/sound.ts#L62)

是否先柔和中止当前正在播放的内置合成音

#### Inherited from

[`ISoundPlayOptions`](ISoundPlayOptions.md).[`interrupt`](ISoundPlayOptions.md#interrupt)

***

### release?

> `optional` **release?**: `number`

Defined in: [lib/sound.ts:78](https://github.com/maiyun/clickgo/blob/master/dist/lib/sound.ts#L78)

淡出时长（秒），未指定时按 duration 自动柔化

***

### strum?

> `optional` **strum?**: `number`

Defined in: [lib/sound.ts:70](https://github.com/maiyun/clickgo/blob/master/dist/lib/sound.ts#L70)

各音依次错开的扫弦间隔（秒），0 为齐奏和弦，建议 0.015 - 0.05 营造类和弦感，默认 0

***

### volume?

> `optional` **volume?**: `number`

Defined in: [lib/sound.ts:58](https://github.com/maiyun/clickgo/blob/master/dist/lib/sound.ts#L58)

单次相对音量倍率（0 - 1），默认 1，最终受全局 sound.volume 约束

#### Inherited from

[`ISoundPlayOptions`](ISoundPlayOptions.md).[`volume`](ISoundPlayOptions.md#volume)

***

### wave?

> `optional` **wave?**: [`TSoundWave`](../type-aliases/TSoundWave.md)

Defined in: [lib/sound.ts:72](https://github.com/maiyun/clickgo/blob/master/dist/lib/sound.ts#L72)

波形类型，默认 sine
