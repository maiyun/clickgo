[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/tool](../index.md) / isNewerVersion

# Function: isNewerVersion()

> **isNewerVersion**(`current`, `candidate`): `boolean` \| `null`

Defined in: [lib/tool/version.ts:128](https://github.com/maiyun/clickgo/blob/master/dist/lib/tool/version.ts#L128)

判断候选版本是否高于当前版本

## Parameters

### current

`string`

当前应用版本

### candidate

`string`

更新清单中的候选版本

## Returns

`boolean` \| `null`

候选版本更高返回 true，相等或更旧返回 false；任一格式无效返回 null
