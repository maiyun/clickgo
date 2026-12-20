[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/native](../index.md) / formatPath

# Function: formatPath()

> **formatPath**(`cgPath`): `string`

Defined in: [lib/native.ts:220](https://github.com/maiyun/clickgo/blob/master/dist/lib/native.ts#L220)

将 ClickGo 统一路径转为宿主操作系统路径（Windows 下 /c/a/b 转为 C:\a\b）

## Parameters

### cgPath

`string`

ClickGo 路径（不含 /storage 前缀）

## Returns

`string`

供宿主原生接口使用的系统路径
