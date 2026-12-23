[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/host](../index.md) / emitServiceEvent

# Function: emitServiceEvent()

> **emitServiceEvent**(`current`, `service`, `event`, `data?`, `targetTaskId?`): `Promise`\<`boolean`\>

Defined in: [lib/host.ts:432](https://github.com/maiyun/clickgo/blob/master/dist/lib/host.ts#L432)

由宿主向应用分发自定义扩展服务事件（仅允许 sysId 调用），触发 onHostServiceEvent

## Parameters

### current

`string`

仅允许系统级 sysId 调用

### service

`string`

服务命名空间

### event

`string`

事件名

### data?

`any`

可选事件数据

### targetTaskId?

`string`

指定目标任务 ID；省略时广播给全部运行中任务与 Boot

## Returns

`Promise`\<`boolean`\>

是否成功进入分发
