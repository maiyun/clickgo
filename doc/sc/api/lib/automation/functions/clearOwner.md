[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/automation](../index.md) / clearOwner

# Function: clearOwner()

> **clearOwner**(`taskId`, `formId?`): `void`

Defined in: [lib/automation.ts:768](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation.ts#L768)

**`Internal`**

框架生命周期清理：窗体或任务销毁时自动回收指针场景、快照引用与保留命令状态

## Parameters

### taskId

`string`

所属任务

### formId?

`string` = `''`

所属窗体，不传时清理整个任务

## Returns

`void`

无返回值
