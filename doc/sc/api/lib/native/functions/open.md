[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/native](../index.md) / open

# Function: open()

> **open**(`options?`, `current?`): `Promise`\<`string`[] \| `null`\>

Defined in: [lib/native.ts:778](https://github.com/maiyun/clickgo/blob/master/dist/lib/native.ts#L778)

弹出原生文件/目录选择框，选中路径会自动获得临时单文件读取授权

## Parameters

### options?

#### filters?

`object`[]

#### path?

`string`

#### props?

\{ `directory?`: `boolean`; `file?`: `boolean`; `multi?`: `boolean`; \}

#### props.directory?

`boolean`

#### props.file?

`boolean`

#### props.multi?

`boolean`

#### title?

`string`

### current?

[`TCurrent`](../../core/type-aliases/TCurrent.md) = `sysId`

## Returns

`Promise`\<`string`[] \| `null`\>
