[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/host](../index.md) / getDbDriver

# Function: getDbDriver()

> **getDbDriver**(): [`IDbDriver`](../interfaces/IDbDriver.md) \| `null`

Defined in: [lib/host.ts:489](https://github.com/maiyun/clickgo/blob/master/dist/lib/host.ts#L489)

**`Internal`**

读取已解析的数据库驱动；未显式覆写且浏览器支持 Worker + OPFS 时返回懒加载 SQLite WASM 驱动

## Returns

[`IDbDriver`](../interfaces/IDbDriver.md) \| `null`
