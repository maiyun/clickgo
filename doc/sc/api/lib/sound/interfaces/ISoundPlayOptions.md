[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/sound](../index.md) / ISoundPlayOptions

# Interface: ISoundPlayOptions

Defined in: lib/sound.ts:49

声音播放选项

## Properties

### cutoff?

> `optional` **cutoff?**: `number`

Defined in: lib/sound.ts:53

低通滤波截止频率（Hz），用于柔化高频毛刺

***

### interrupt?

> `optional` **interrupt?**: `boolean`

Defined in: lib/sound.ts:55

是否先柔和中止当前正在播放的内置合成音

***

### volume?

> `optional` **volume?**: `number`

Defined in: lib/sound.ts:51

单次相对音量倍率（0 - 1），默认 1，最终受全局 sound.volume 约束
