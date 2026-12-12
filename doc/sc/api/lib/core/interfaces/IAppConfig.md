[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/core](../index.md) / IAppConfig

# Interface: IAppConfig

Defined in: [lib/core.ts:1463](https://github.com/maiyun/clickgo/blob/master/dist/lib/core.ts#L1463)

应用文件包 config

## Properties

### author

> **author**: `string`

Defined in: [lib/core.ts:1476](https://github.com/maiyun/clickgo/blob/master/dist/lib/core.ts#L1476)

作者

***

### controls

> **controls**: `string`[]

Defined in: [lib/core.ts:1479](https://github.com/maiyun/clickgo/blob/master/dist/lib/core.ts#L1479)

将要加载的控件

***

### files?

> `optional` **files?**: `string`[]

Defined in: [lib/core.ts:1492](https://github.com/maiyun/clickgo/blob/master/dist/lib/core.ts#L1492)

将要加载的非 js 文件列表，打包为 cga 模式下此配置可省略

***

### icon?

> `optional` **icon?**: `string`

Defined in: [lib/core.ts:1489](https://github.com/maiyun/clickgo/blob/master/dist/lib/core.ts#L1489)

图标路径，需包含扩展名

***

### id?

> `optional` **id?**: `string`

Defined in: [lib/core.ts:1468](https://github.com/maiyun/clickgo/blob/master/dist/lib/core.ts#L1468)

固定应用 ID，如 net.example.notepad；Native 持久存储必填，跨位置和版本保持不变
1-128 位字母、数字、点、下划线或连字符，以字母或数字开头。

***

### locales?

> `optional` **locales?**: `Record`\<`string`, `string`\>

Defined in: [lib/core.ts:1485](https://github.com/maiyun/clickgo/blob/master/dist/lib/core.ts#L1485)

将自动加载的语言包，path: lang

***

### modules?

> `optional` **modules?**: `string`[]

Defined in: [lib/core.ts:1494](https://github.com/maiyun/clickgo/blob/master/dist/lib/core.ts#L1494)

要提前加载的库名

***

### name

> **name**: `string`

Defined in: [lib/core.ts:1470](https://github.com/maiyun/clickgo/blob/master/dist/lib/core.ts#L1470)

应用名

***

### permissions?

> `optional` **permissions?**: `string`[]

Defined in: [lib/core.ts:1483](https://github.com/maiyun/clickgo/blob/master/dist/lib/core.ts#L1483)

将自动申请的权限

***

### style?

> `optional` **style?**: `string`

Defined in: [lib/core.ts:1487](https://github.com/maiyun/clickgo/blob/master/dist/lib/core.ts#L1487)

全局样式，不带扩展名，系统会在末尾添加 .css

***

### themes?

> `optional` **themes?**: `string`[]

Defined in: [lib/core.ts:1481](https://github.com/maiyun/clickgo/blob/master/dist/lib/core.ts#L1481)

将自动加载的主题

***

### ver

> **ver**: `number`

Defined in: [lib/core.ts:1472](https://github.com/maiyun/clickgo/blob/master/dist/lib/core.ts#L1472)

发行版本

***

### version

> **version**: `string`

Defined in: [lib/core.ts:1474](https://github.com/maiyun/clickgo/blob/master/dist/lib/core.ts#L1474)

发行版本字符串
