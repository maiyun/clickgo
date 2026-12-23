[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/tool](../index.md) / compareVersion

# Function: compareVersion()

> **compareVersion**(`a`, `b`): `0` \| `1` \| `-1` \| `null`

Defined in: [lib/tool/version.ts:95](https://github.com/maiyun/clickgo/blob/master/dist/lib/tool/version.ts#L95)

比较两个语义版本号（与 ClickGo Native 更新器规则一致）

## Parameters

### a

`string`

版本 A

### b

`string`

版本 B

## Returns

`0` \| `1` \| `-1` \| `null`

A > B 返回 1，A < B 返回 -1，相等返回 0；任一格式无效返回 null
