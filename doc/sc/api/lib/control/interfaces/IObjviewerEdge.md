[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/control](../index.md) / IObjviewerEdge

# Interface: IObjviewerEdge

Defined in: [lib/control.ts:1825](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1825)

按稳定节点或分区 ID 声明的连接，端点暂不存在时不绘制，不保存 DOM 引用

## Properties

### animation?

> `optional` **animation?**: `"none"` \| `"dash"` \| `"dots"`

Defined in: [lib/control.ts:1832](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1832)

默认 none，dash 为流动虚线，dots 为静止底线上的移动圆点

***

### direction?

> `optional` **direction?**: `"reverse"` \| `"forward"` \| `"both"`

Defined in: [lib/control.ts:1834](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1834)

默认 forward，沿 source 到 target；reverse 反向，both 双向

***

### dotCount?

> `optional` **dotCount?**: `number`

Defined in: [lib/control.ts:1838](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1838)

dots 模式每个方向的圆点数，默认 3，取整并限制为 1–8

***

### duration?

> `optional` **duration?**: `number`

Defined in: [lib/control.ts:1836](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1836)

动画周期，单位秒，默认 3，限制为 0.25–60；dots 为走完整条路径的时间

***

### label?

> `optional` **label?**: `string`

Defined in: [lib/control.ts:1828](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1828)

***

### source

> **source**: `string`

Defined in: [lib/control.ts:1826](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1826)

***

### status?

> `optional` **status?**: [`TObjviewerStatus`](../type-aliases/TObjviewerStatus.md)

Defined in: [lib/control.ts:1830](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1830)

默认 default，连接状态由应用明确提供

***

### target

> **target**: `string`

Defined in: [lib/control.ts:1827](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1827)
