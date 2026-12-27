[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/automation](../index.md) / TAutomationResult

# Type Alias: TAutomationResult\<T\>

> **TAutomationResult**\<`T`\> = \{ `data`: `T`; `ok`: `true`; \} \| \{ `error`: \{ `code`: `string`; `details?`: `unknown`; `message`: `string`; \}; `ok`: `false`; \}

Defined in: [lib/automation/types.ts:252](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L252)

自动化统一返回结构（与 clickgo.command 失败编码体系保持一致）

## Type Parameters

### T

`T`
