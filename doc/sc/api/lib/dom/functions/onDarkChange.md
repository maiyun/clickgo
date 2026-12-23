[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/dom](../index.md) / onDarkChange

# Function: onDarkChange()

> **onDarkChange**(`listener`): () => `void`

Defined in: [lib/dom.ts:2382](https://github.com/maiyun/clickgo/blob/master/dist/lib/dom.ts#L2382)

**`Internal`**

订阅系统亮暗态（dom.is.dark）变化，供框架内部模块（如 theme.applyMode）自动响应

## Parameters

### listener

(`dark`) => `void`

变化回调，参数为最新是否深色

## Returns

取消订阅函数

() => `void`
