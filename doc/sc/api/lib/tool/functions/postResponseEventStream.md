[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/tool](../index.md) / postResponseEventStream

# Function: postResponseEventStream()

> **postResponseEventStream**(`url`, `data`, `opts?`): `AbortController`

Defined in: [lib/tool.ts:505](https://github.com/maiyun/clickgo/blob/master/dist/lib/tool.ts#L505)

发起 JSON POST 请求并消费标准 SSE 事件流
正确透传 opts.init（如自定义 X-Session 头、credentials、外部 signal），支持 WHATWG SSE 多行 data、
event/id/retry 字段及注释心跳帧；响应非 2xx 或非 text/event-stream 时触发 onError（兼容回退 onTimeout）。

## Parameters

### url

`string`

请求地址

### data

`Record`\<`string`, `any`\>

JSON 请求体对象

### opts?

[`IPostEventStreamOptions`](../interfaces/IPostEventStreamOptions.md) = `{}`

流事件与请求选项

## Returns

`AbortController`

返回可随时中止连接的 AbortController
