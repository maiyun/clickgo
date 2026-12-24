[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/control](../index.md) / IObjviewerEdge

# Interface: IObjviewerEdge

Defined in: [lib/control.ts:1930](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1930)

按稳定节点或分区 ID 声明的连接，端点暂不存在时不绘制，不保存 DOM 引用

## Properties

### animation?

> `optional` **animation?**: `"none"` \| `"dash"` \| `"dots"`

Defined in: [lib/control.ts:1937](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1937)

默认 none，dash 为流动虚线，dots 为静止底线上的移动圆点

***

### direction?

> `optional` **direction?**: `"reverse"` \| `"forward"` \| `"both"`

Defined in: [lib/control.ts:1939](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1939)

默认 forward，沿 source 到 target；reverse 反向，both 双向

***

### dotCount?

> `optional` **dotCount?**: `number`

Defined in: [lib/control.ts:1943](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1943)

dots 模式每个方向的圆点数，默认 3，取整并限制为 1–8

***

### duration?

> `optional` **duration?**: `number`

Defined in: [lib/control.ts:1941](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1941)

动画周期，单位秒，默认 3，限制为 0.25–60；dots 为走完整条路径的时间

***

### label?

> `optional` **label?**: `string`

Defined in: [lib/control.ts:1933](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1933)

***

### source

> **source**: `string`

Defined in: [lib/control.ts:1931](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1931)

***

### status?

> `optional` **status?**: [`TObjviewerStatus`](../type-aliases/TObjviewerStatus.md)

Defined in: [lib/control.ts:1935](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1935)

默认 default，连接状态由应用明确提供

***

### target

> **target**: `string`

Defined in: [lib/control.ts:1932](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1932)
