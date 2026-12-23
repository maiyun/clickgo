[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/host](../index.md) / IHostContext

# Interface: IHostContext

Defined in: [lib/host/types.ts:49](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L49)

框架解析后的可信任务上下文，业务代码不可伪造

## Properties

### appId

> **appId**: `string`

Defined in: [lib/host/types.ts:53](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L53)

应用隔离标识：优先 config.id，缺省回退任务路径

***

### hasStableAppId

> **hasStableAppId**: `boolean`

Defined in: [lib/host/types.ts:55](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L55)

是否具备显式声明的稳定 config.id

***

### isSys

> **isSys**: `boolean`

Defined in: [lib/host/types.ts:63](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L63)

是否为系统级调用

***

### path

> **path**: `string`

Defined in: [lib/host/types.ts:57](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L57)

应用运行路径

***

### taskId

> **taskId**: `string`

Defined in: [lib/host/types.ts:51](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L51)

当前任务 ID 或 sysId

***

### update?

> `optional` **update?**: `string`

Defined in: [lib/host/types.ts:61](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L61)

当前应用声明的更新清单地址（来自 config.json 的 update）

***

### version?

> `optional` **version?**: `string`

Defined in: [lib/host/types.ts:59](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L59)

当前应用版本字符串（来自 config.json）
