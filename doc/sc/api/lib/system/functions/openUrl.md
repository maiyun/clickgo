[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/system](../index.md) / openUrl

# Function: openUrl()

> **openUrl**(`current`, `url`): `Promise`\<`boolean`\>

Defined in: [lib/system.ts:64](https://github.com/maiyun/clickgo/blob/master/dist/lib/system.ts#L64)

打开外部链接（Native 走默认浏览器，独立网页走新标签，WebOS 可接管路由）

## Parameters

### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

当前任务或窗体

### url

`string`

目标 URL

## Returns

`Promise`\<`boolean`\>

是否打开成功
