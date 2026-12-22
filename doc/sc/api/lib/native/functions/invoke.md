[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/native](../index.md) / invoke

# Function: invoke()

> **invoke**(`current`, `command`, `payload?`): `Promise`\<`any`\>

Defined in: [lib/native.ts:453](https://github.com/maiyun/clickgo/blob/master/dist/lib/native.ts#L453)

按当前任务的 sessionToken 向 Rust 宿主调用域点分命令

## Parameters

### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

当前任务、窗体或 sysId

### command

`string`

域点分命令名，如 fs.readText 或 ext.demo.daemonStatus

### payload?

`Record`\<`string`, `any`\> = `{}`

JSON 请求参数

## Returns

`Promise`\<`any`\>

命令返回数据，非 Native 环境返回 null
