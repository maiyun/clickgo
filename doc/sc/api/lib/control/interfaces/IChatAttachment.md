[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/control](../index.md) / IChatAttachment

# Interface: IChatAttachment

Defined in: [lib/control.ts:1970](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1970)

聊天附件/图片项（发送前预览与发送后展示共用）

## Properties

### id

> **id**: `string`

Defined in: [lib/control.ts:1972](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1972)

唯一标识

***

### name

> **name**: `string`

Defined in: [lib/control.ts:1976](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1976)

文件或图片展示名称

***

### size?

> `optional` **size?**: `number`

Defined in: [lib/control.ts:1980](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1980)

可选文件字节大小

***

### status?

> `optional` **status?**: `"error"` \| `"uploading"` \| `"ready"`

Defined in: [lib/control.ts:1982](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1982)

可选上传状态

***

### type

> **type**: `"image"` \| `"file"`

Defined in: [lib/control.ts:1974](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1974)

附件类型：image 图片、file 普通文件

***

### url?

> `optional` **url?**: `string`

Defined in: [lib/control.ts:1978](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1978)

资源地址（图片地址或文件链接）
