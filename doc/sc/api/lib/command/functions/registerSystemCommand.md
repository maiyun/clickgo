[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/command](../index.md) / registerSystemCommand

# Function: registerSystemCommand()

> **registerSystemCommand**\<`T`\>(`current`, `definition`): `boolean`

Defined in: [lib/command.ts:112](https://github.com/maiyun/clickgo/blob/master/dist/lib/command.ts#L112)

**`Internal`**

注册框架保留系统命令（如 clickgo.ui.* 自动化命令），与业务命令共用校验、权限、WebMCP 与 Native MCP

## Type Parameters

### T

`T` *extends* `Record`\<`string`, [`TJson`](../../tool/type-aliases/TJson.md)\>

## Parameters

### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

所属任务或范围

### definition

[`IDefinition`](../interfaces/IDefinition.md)\<`T`\>

保留命令定义

## Returns

`boolean`

是否注册成功
