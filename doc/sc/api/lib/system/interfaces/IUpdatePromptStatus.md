[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/system](../index.md) / IUpdatePromptStatus

# Interface: IUpdatePromptStatus

Defined in: [lib/system/update-prompt.ts:27](https://github.com/maiyun/clickgo/blob/master/dist/lib/system/update-prompt.ts#L27)

内置更新交互流程向外同步的实时状态

## Properties

### installing

> **installing**: `boolean`

Defined in: [lib/system/update-prompt.ts:30](https://github.com/maiyun/clickgo/blob/master/dist/lib/system/update-prompt.ts#L30)

***

### progress?

> `optional` **progress?**: [`IUpdateProgress`](../../host/interfaces/IUpdateProgress.md)

Defined in: [lib/system/update-prompt.ts:31](https://github.com/maiyun/clickgo/blob/master/dist/lib/system/update-prompt.ts#L31)

***

### status

> **status**: `"idle"` \| `"checking"` \| `"downloading"` \| `"restarting"`

Defined in: [lib/system/update-prompt.ts:28](https://github.com/maiyun/clickgo/blob/master/dist/lib/system/update-prompt.ts#L28)

***

### text

> **text**: `string`

Defined in: [lib/system/update-prompt.ts:29](https://github.com/maiyun/clickgo/blob/master/dist/lib/system/update-prompt.ts#L29)
