[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/core](../index.md) / IMonacoLoader

# Interface: IMonacoLoader

Defined in: [lib/core.ts:1580](https://github.com/maiyun/clickgo/blob/master/dist/lib/core.ts#L1580)

Monaco 模块的加载资源，编辑器实例由控件在独立 srcdoc iframe 内加载

## Properties

### loader

> **loader**: `string`

Defined in: [lib/core.ts:1582](https://github.com/maiyun/clickgo/blob/master/dist/lib/core.ts#L1582)

AMD loader 脚本地址

***

### vs

> **vs**: `string`

Defined in: [lib/core.ts:1584](https://github.com/maiyun/clickgo/blob/master/dist/lib/core.ts#L1584)

Monaco vs 资源根路径

***

### workers

> **workers**: `object`

Defined in: [lib/core.ts:1586](https://github.com/maiyun/clickgo/blob/master/dist/lib/core.ts#L1586)

各语言单文件 Worker 地址

#### css

> **css**: `string`

#### editor

> **editor**: `string`

#### html

> **html**: `string`

#### json

> **json**: `string`

#### typescript

> **typescript**: `string`
