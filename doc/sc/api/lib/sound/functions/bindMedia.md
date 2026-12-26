[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/sound](../index.md) / bindMedia

# Function: bindMedia()

> **bindMedia**(`media`, `volume?`): [`ISoundMediaBinding`](../interfaces/ISoundMediaBinding.md)

Defined in: [lib/sound.ts:393](https://github.com/maiyun/clickgo/blob/master/dist/lib/sound.ts#L393)

将原生音频/视频元素绑定到全局 sound.volume，按“媒体相对音量 × 全局音量”自动同步
同一媒体元素重复绑定时会以最新绑定为准，旧句柄自动失效；组件卸载时请调用返回句柄的 unbind 释放引用。

## Parameters

### media

[`ISoundMediaTarget`](../interfaces/ISoundMediaTarget.md)

目标媒体元素（如 audio、video 或 this.refs 媒体节点，须支持 volume 属性）

### volume?

`number` = `DEFAULT_VOLUME`

该媒体自身的相对音量（0 - 1），默认 1

## Returns

[`ISoundMediaBinding`](../interfaces/ISoundMediaBinding.md)

用于更新相对音量或解除绑定的控制句柄
