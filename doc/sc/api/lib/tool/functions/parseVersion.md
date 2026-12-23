[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/tool](../index.md) / parseVersion

# Function: parseVersion()

> **parseVersion**(`raw`): [`IParsedVersion`](../interfaces/IParsedVersion.md) \| `null`

Defined in: [lib/tool/version.ts:67](https://github.com/maiyun/clickgo/blob/master/dist/lib/tool/version.ts#L67)

解析标准语义版本号（X.Y.Z，支持可选前导 v 与 -prerelease），拒绝前导零与不安全整数

## Parameters

### raw

`string`

原始版本字符串

## Returns

[`IParsedVersion`](../interfaces/IParsedVersion.md) \| `null`

解析结果；格式无效返回 null
