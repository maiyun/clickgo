[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/fs](../index.md) / saveDialog

# Function: saveDialog()

> **saveDialog**(`current`, `options?`): `Promise`\<`string` \| `null`\>

Defined in: [lib/fs.ts:185](https://github.com/maiyun/clickgo/blob/master/dist/lib/fs.ts#L185)

弹出跨宿主文件保存框，统一返回完整 ClickGo 标准路径并自动授予当前任务单路径写入权限

## Parameters

### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

当前任务或窗体

### options?

[`ISaveDialogOptions`](../../host/interfaces/ISaveDialogOptions.md) = `{}`

标题、默认文件名、初始标准路径与扩展名过滤

## Returns

`Promise`\<`string` \| `null`\>

选中的 ClickGo 标准路径（如 /storage/... 或 /mounted/...）；取消或不支持返回 null
