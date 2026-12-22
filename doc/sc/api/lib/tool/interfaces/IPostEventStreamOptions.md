[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/tool](../index.md) / IPostEventStreamOptions

# Interface: IPostEventStreamOptions

Defined in: [lib/tool.ts:472](https://github.com/maiyun/clickgo/blob/master/dist/lib/tool.ts#L472)

postResponseEventStream 选项

## Properties

### init?

> `optional` **init?**: `RequestInit`

Defined in: [lib/tool.ts:474](https://github.com/maiyun/clickgo/blob/master/dist/lib/tool.ts#L474)

透传给 fetch 的附加选项（如 headers、credentials、signal）；自定义 headers 会与默认 JSON/SSE 头合并

***

### onData?

> `optional` **onData?**: (`chunk`) => `void` \| `Promise`\<`void`\>

Defined in: [lib/tool.ts:489](https://github.com/maiyun/clickgo/blob/master/dist/lib/tool.ts#L489)

兼容旧协议：文本数据增量回调

#### Parameters

##### chunk

`string`

#### Returns

`void` \| `Promise`\<`void`\>

***

### onEnd?

> `optional` **onEnd?**: (`info?`) => `void` \| `Promise`\<`void`\>

Defined in: [lib/tool.ts:491](https://github.com/maiyun/clickgo/blob/master/dist/lib/tool.ts#L491)

结束事件回调，流自然结束、主动中止或异常均会回调

#### Parameters

##### info?

[`IEventStreamEndInfo`](IEventStreamEndInfo.md)

#### Returns

`void` \| `Promise`\<`void`\>

***

### onError?

> `optional` **onError?**: (`err`) => `void` \| `Promise`\<`void`\>

Defined in: [lib/tool.ts:480](https://github.com/maiyun/clickgo/blob/master/dist/lib/tool.ts#L480)

非 2xx 或非 text/event-stream 响应、以及网络/读取异常时回调（主动 abort 不触发）

#### Parameters

##### err

[`IEventStreamError`](IEventStreamError.md)

#### Returns

`void` \| `Promise`\<`void`\>

***

### onEvent?

> `optional` **onEvent?**: (`ev`) => `void` \| `Promise`\<`void`\>

Defined in: [lib/tool.ts:478](https://github.com/maiyun/clickgo/blob/master/dist/lib/tool.ts#L478)

通用标准 SSE 帧回调（每次收到完整事件帧时触发，自动忽略注释心跳行）

#### Parameters

##### ev

[`IEventStreamMessage`](IEventStreamMessage.md)

#### Returns

`void` \| `Promise`\<`void`\>

***

### onInit?

> `optional` **onInit?**: (`data`) => `void` \| `Promise`\<`void`\>

Defined in: [lib/tool.ts:482](https://github.com/maiyun/clickgo/blob/master/dist/lib/tool.ts#L482)

兼容旧协议：初始化回调（data 为含 init 字段的 JSON 时触发）

#### Parameters

##### data

###### name

`string`

chat name

###### uid

`string`

chat uid

#### Returns

`void` \| `Promise`\<`void`\>

***

### onStart?

> `optional` **onStart?**: (`res?`) => `void` \| `Promise`\<`void`\>

Defined in: [lib/tool.ts:476](https://github.com/maiyun/clickgo/blob/master/dist/lib/tool.ts#L476)

连接成功建立且响应为 2xx text/event-stream 时回调

#### Parameters

##### res?

`Response`

#### Returns

`void` \| `Promise`\<`void`\>

***

### onTimeout?

> `optional` **onTimeout?**: () => `void` \| `Promise`\<`void`\>

Defined in: [lib/tool.ts:493](https://github.com/maiyun/clickgo/blob/master/dist/lib/tool.ts#L493)

连接失败（onStart 前调用，未提供 onError 时非 SSE/非 2xx 也会回退触发）

#### Returns

`void` \| `Promise`\<`void`\>
