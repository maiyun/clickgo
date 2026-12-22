[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/host](../index.md) / IHostContext

# Interface: IHostContext

Defined in: lib/host/types.ts:47

框架解析后的可信任务上下文，业务代码不可伪造

## Properties

### appId

> **appId**: `string`

Defined in: lib/host/types.ts:51

应用隔离标识：优先 config.id，缺省回退任务路径

***

### hasStableAppId

> **hasStableAppId**: `boolean`

Defined in: lib/host/types.ts:53

是否具备显式声明的稳定 config.id

***

### isSys

> **isSys**: `boolean`

Defined in: lib/host/types.ts:57

是否为系统级调用

***

### path

> **path**: `string`

Defined in: lib/host/types.ts:55

应用运行路径

***

### taskId

> **taskId**: `string`

Defined in: lib/host/types.ts:49

当前任务 ID 或 sysId
