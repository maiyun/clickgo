[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/native](../index.md) / invokeSys

# Function: invokeSys()

> **invokeSys**(`current`, `command`, `payload?`): `Promise`\<`any`\>

Defined in: [lib/native.ts:437](https://github.com/maiyun/clickgo/blob/master/dist/lib/native.ts#L437)

向宿主发送系统级指令（仅 sysId 可调用）

## Parameters

### current

`string`

仅支持 sysId

### command

`string`

域点分命令名

### payload?

`Record`\<`string`, `any`\> = `{}`

JSON 请求参数

## Returns

`Promise`\<`any`\>

命令返回数据
