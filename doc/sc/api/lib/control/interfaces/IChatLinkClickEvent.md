[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/control](../index.md) / IChatLinkClickEvent

# Interface: IChatLinkClickEvent

Defined in: [lib/control.ts:2292](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2292)

聊天正文链接点击事件（可调用 preventDefault 拦截以执行应用内跳转）

## Extends

- [`ICustomEvent`](ICustomEvent.md)

## Properties

### detail

> **detail**: `object`

Defined in: [lib/control.ts:2293](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2293)

#### event

> **event**: `MouseEvent`

#### href

> **href**: `string`

#### message

> **message**: [`IChatMessage`](IChatMessage.md)

#### target

> **target**: `string`

***

### go

> **go**: `boolean`

Defined in: [lib/control.ts:1116](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1116)

#### Inherited from

[`ICustomEvent`](ICustomEvent.md).[`go`](ICustomEvent.md#go)

***

### preventDefault

> **preventDefault**: () => `void`

Defined in: [lib/control.ts:1117](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1117)

#### Returns

`void`

#### Inherited from

[`ICustomEvent`](ICustomEvent.md).[`preventDefault`](ICustomEvent.md#preventdefault)
