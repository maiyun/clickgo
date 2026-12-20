[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/control](../index.md) / IChatAttachment

# Interface: IChatAttachment

Defined in: [lib/control.ts:1981](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1981)

聊天附件/图片项（发送前预览与发送后展示共用）

## Properties

### id

> **id**: `string`

Defined in: [lib/control.ts:1983](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1983)

唯一标识

***

### name

> **name**: `string`

Defined in: [lib/control.ts:1987](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1987)

文件或图片展示名称

***

### size?

> `optional` **size?**: `number`

Defined in: [lib/control.ts:1991](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1991)

可选文件字节大小

***

### status?

> `optional` **status?**: `"error"` \| `"uploading"` \| `"ready"`

Defined in: [lib/control.ts:1993](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1993)

可选上传状态

***

### type

> **type**: `"image"` \| `"file"`

Defined in: [lib/control.ts:1985](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1985)

附件类型：image 图片、file 普通文件

***

### url?

> `optional` **url?**: `string`

Defined in: [lib/control.ts:1989](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1989)

资源地址（图片地址或文件链接）
