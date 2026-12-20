[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/sound](../index.md) / ISoundPlayOptions

# Interface: ISoundPlayOptions

Defined in: [lib/sound.ts:56](https://github.com/maiyun/clickgo/blob/master/dist/lib/sound.ts#L56)

声音播放选项

## Extended by

- [`ISoundChordOptions`](ISoundChordOptions.md)

## Properties

### cutoff?

> `optional` **cutoff?**: `number`

Defined in: [lib/sound.ts:60](https://github.com/maiyun/clickgo/blob/master/dist/lib/sound.ts#L60)

低通滤波截止频率（Hz），用于柔化高频毛刺

***

### interrupt?

> `optional` **interrupt?**: `boolean`

Defined in: [lib/sound.ts:62](https://github.com/maiyun/clickgo/blob/master/dist/lib/sound.ts#L62)

是否先柔和中止当前正在播放的内置合成音

***

### volume?

> `optional` **volume?**: `number`

Defined in: [lib/sound.ts:58](https://github.com/maiyun/clickgo/blob/master/dist/lib/sound.ts#L58)

单次相对音量倍率（0 - 1），默认 1，最终受全局 sound.volume 约束
