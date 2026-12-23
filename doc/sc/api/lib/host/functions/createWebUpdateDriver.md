[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/host](../index.md) / createWebUpdateDriver

# Function: createWebUpdateDriver()

> **createWebUpdateDriver**(`options?`): [`IUpdateDriver`](../interfaces/IUpdateDriver.md)

Defined in: [lib/host/web.ts:814](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/web.ts#L814)

创建读取标准 ClickGo latest.json 清单的默认独立网页更新驱动

## Parameters

### options?

[`IWebUpdateDriverOptions`](../interfaces/IWebUpdateDriverOptions.md) = `{}`

可选清单地址解析器与超时设置；默认直接读取应用 config.json 的 update 字段

## Returns

[`IUpdateDriver`](../interfaces/IUpdateDriver.md)

独立网页更新驱动
