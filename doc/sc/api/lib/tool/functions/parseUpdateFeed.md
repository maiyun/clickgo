[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/tool](../index.md) / parseUpdateFeed

# Function: parseUpdateFeed()

> **parseUpdateFeed**(`json`): [`IUpdateFeed`](../interfaces/IUpdateFeed.md) \| `null`

Defined in: [lib/tool/version.ts:138](https://github.com/maiyun/clickgo/blob/master/dist/lib/tool/version.ts#L138)

校验并规范化标准 ClickGo 更新清单 latest.json

## Parameters

### json

`unknown`

解析后的 JSON 值

## Returns

[`IUpdateFeed`](../interfaces/IUpdateFeed.md) \| `null`

规范化后的更新清单；既无合法 cga.version 也无合法顶层 version 时返回 null
