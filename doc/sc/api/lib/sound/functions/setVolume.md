[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/sound](../index.md) / setVolume

# Function: setVolume()

> **setVolume**(`volume`): `number`

Defined in: [lib/sound.ts:329](https://github.com/maiyun/clickgo/blob/master/dist/lib/sound.ts#L329)

设置全局声音音量并写入 core.config['sound.volume']；设为 0 仅将主增益静音，不中止当前正在播放的声音

## Parameters

### volume

`number`

目标音量（0 - 1）

## Returns

`number`

归一化后的实际音量
