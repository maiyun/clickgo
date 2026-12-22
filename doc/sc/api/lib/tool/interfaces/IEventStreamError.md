[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/tool](../index.md) / IEventStreamError

# Interface: IEventStreamError

Defined in: [lib/tool.ts:450](https://github.com/maiyun/clickgo/blob/master/dist/lib/tool.ts#L450)

SSE 请求失败或返回非流式响应时的错误详情

## Properties

### body?

> `optional` **body?**: `string`

Defined in: [lib/tool.ts:456](https://github.com/maiyun/clickgo/blob/master/dist/lib/tool.ts#L456)

响应文本正文（如有）

***

### contentType

> **contentType**: `string`

Defined in: [lib/tool.ts:454](https://github.com/maiyun/clickgo/blob/master/dist/lib/tool.ts#L454)

响应 Content-Type 头部

***

### error?

> `optional` **error?**: `unknown`

Defined in: [lib/tool.ts:460](https://github.com/maiyun/clickgo/blob/master/dist/lib/tool.ts#L460)

原始网络或读取异常（如有）

***

### json?

> `optional` **json?**: `unknown`

Defined in: [lib/tool.ts:458](https://github.com/maiyun/clickgo/blob/master/dist/lib/tool.ts#L458)

响应正文为合法 JSON 时的解析结果（如业务鉴权错误对象）

***

### status

> **status**: `number`

Defined in: [lib/tool.ts:452](https://github.com/maiyun/clickgo/blob/master/dist/lib/tool.ts#L452)

HTTP 状态码，网络层异常时为 0
