[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/native](../index.md) / parsePath

# Function: parsePath()

> **parsePath**(`rawPath`): `string`

Defined in: [lib/native.ts:203](https://github.com/maiyun/clickgo/blob/master/dist/lib/native.ts#L203)

将宿主返回的操作系统路径转为 ClickGo 统一路径（Windows 盘符 C:\a\b 转为 /c/a/b）

## Parameters

### rawPath

`string`

宿主原生路径

## Returns

`string`

以 / 开头的 ClickGo 路径（不含 /storage 前缀）
