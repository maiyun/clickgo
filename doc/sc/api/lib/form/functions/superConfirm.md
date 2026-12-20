[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/form](../index.md) / superConfirm

# Function: superConfirm()

> **superConfirm**(`current`, `html`, `opt?`): `Promise`\<`boolean`\>

Defined in: [lib/form/system.ts:557](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/system.ts#L557)

显示最高级别系统询问框（权限申请、卸载、清空及 AI 高危操作共用）

## Parameters

### current

`string`

系统级 ID

### html

`string`

询问框内容 HTML（动态内容由调用方先 escapeHTML）

### opt?

[`ISuperConfirmOptions`](../interfaces/ISuperConfirmOptions.md) = `{}`

可选标题、按钮文案、高危样式与取消信号

## Returns

`Promise`\<`boolean`\>

用户选择；ID 不匹配、已有询问框或信号中止时返回 false
