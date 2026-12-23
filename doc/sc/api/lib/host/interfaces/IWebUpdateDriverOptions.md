[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/host](../index.md) / IWebUpdateDriverOptions

# Interface: IWebUpdateDriverOptions

Defined in: [lib/host/types.ts:289](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L289)

独立网页标准 latest.json 更新驱动选项

## Properties

### resolveEndpoint?

> `optional` **resolveEndpoint?**: (`ctx`) => `string` \| `null` \| `undefined`

Defined in: [lib/host/types.ts:291](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L291)

自定义更新清单地址解析器；默认读取应用 config.json 声明的 update 地址

#### Parameters

##### ctx

[`IHostContext`](IHostContext.md)

#### Returns

`string` \| `null` \| `undefined`

***

### timeoutMs?

> `optional` **timeoutMs?**: `number`

Defined in: [lib/host/types.ts:293](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L293)

清单请求超时时间（毫秒），默认 15000
