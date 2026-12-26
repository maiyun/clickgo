[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/sound](../index.md) / ISoundMediaBinding

# Interface: ISoundMediaBinding

Defined in: [lib/sound.ts:90](https://github.com/maiyun/clickgo/blob/master/dist/lib/sound.ts#L90)

已绑定到全局音量的媒体元素控制句柄

## Properties

### getVolume

> **getVolume**: () => `number`

Defined in: [lib/sound.ts:94](https://github.com/maiyun/clickgo/blob/master/dist/lib/sound.ts#L94)

读取该媒体当前记录的相对音量（0 - 1）

#### Returns

`number`

***

### setVolume

> **setVolume**: (`volume`) => `number`

Defined in: [lib/sound.ts:92](https://github.com/maiyun/clickgo/blob/master/dist/lib/sound.ts#L92)

更新该媒体自身的相对音量（0 - 1），并按全局 sound.volume 重算实际输出音量

#### Parameters

##### volume

`number`

#### Returns

`number`

***

### unbind

> **unbind**: () => `void`

Defined in: [lib/sound.ts:96](https://github.com/maiyun/clickgo/blob/master/dist/lib/sound.ts#L96)

解除与全局音量的绑定并释放引用

#### Returns

`void`
