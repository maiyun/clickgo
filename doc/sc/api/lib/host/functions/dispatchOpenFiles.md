[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/host](../index.md) / dispatchOpenFiles

# Function: dispatchOpenFiles()

> **dispatchOpenFiles**(`current`, `paths`, `info`, `targetTaskId?`, `access?`): `Promise`\<`boolean`\>

Defined in: [lib/host.ts:259](https://github.com/maiyun/clickgo/blob/master/dist/lib/host.ts#L259)

统一向应用投递外部文件打开请求（Native 文件关联/拖入或 MAIYUN.RUN 双击云盘文件）

## Parameters

### current

`string`

仅允许系统级 sysId 调用

### paths

`string`[]

完整 ClickGo 标准路径列表（如 /storage/... 或 /mounted/...）

### info

[`IOpenFilesInfo`](../interfaces/IOpenFilesInfo.md)

请求来源与标识

### targetTaskId?

`string`

指定目标任务 ID；省略时按系统事件广播给 Boot 与授权任务

### access?

`"r"` \| `"w"`

自动授予目标任务的单文件权限，默认 'w'（允许编辑后保存回原文件），只读场景可传 'r'

## Returns

`Promise`\<`boolean`\>

是否成功进入分发
