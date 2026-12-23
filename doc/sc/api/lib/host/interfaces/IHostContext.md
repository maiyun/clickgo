[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/host](../index.md) / IHostContext

# Interface: IHostContext

Defined in: [lib/host/types.ts:48](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L48)

框架解析后的可信任务上下文，业务代码不可伪造

## Properties

### appId

> **appId**: `string`

Defined in: [lib/host/types.ts:52](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L52)

应用隔离标识：优先 config.id，缺省回退任务路径

***

### hasStableAppId

> **hasStableAppId**: `boolean`

Defined in: [lib/host/types.ts:54](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L54)

是否具备显式声明的稳定 config.id

***

### isSys

> **isSys**: `boolean`

Defined in: [lib/host/types.ts:58](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L58)

是否为系统级调用

***

### path

> **path**: `string`

Defined in: [lib/host/types.ts:56](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L56)

应用运行路径

***

### taskId

> **taskId**: `string`

Defined in: [lib/host/types.ts:50](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L50)

当前任务 ID 或 sysId
