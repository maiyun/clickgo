[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/fs](../index.md) / openDialog

# Function: openDialog()

> **openDialog**(`current`, `options?`): `Promise`\<`string`[] \| `null`\>

Defined in: [lib/fs.ts:153](https://github.com/maiyun/clickgo/blob/master/dist/lib/fs.ts#L153)

弹出跨宿主文件/目录选择框，统一返回完整 ClickGo 标准路径并自动授予当前任务单路径读写权限

## Parameters

### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

当前任务或窗体

### options?

[`IOpenDialogOptions`](../../host/interfaces/IOpenDialogOptions.md) = `{}`

标题、初始标准路径、扩展名过滤与多选/目录选项

## Returns

`Promise`\<`string`[] \| `null`\>

选中的 ClickGo 标准路径列表（如 /storage/... 或 /mounted/...）；取消或不支持返回 null
