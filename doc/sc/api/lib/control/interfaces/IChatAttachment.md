[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/control](../index.md) / IChatAttachment

# Interface: IChatAttachment

Defined in: [lib/control.ts:2045](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2045)

聊天附件/图片项（发送前预览与发送后展示共用）

## Properties

### id

> **id**: `string`

Defined in: [lib/control.ts:2047](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2047)

唯一标识

***

### name

> **name**: `string`

Defined in: [lib/control.ts:2051](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2051)

文件或图片展示名称

***

### size?

> `optional` **size?**: `number`

Defined in: [lib/control.ts:2055](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2055)

可选文件字节大小

***

### status?

> `optional` **status?**: `"error"` \| `"uploading"` \| `"ready"`

Defined in: [lib/control.ts:2057](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2057)

可选上传状态

***

### type

> **type**: `"image"` \| `"file"`

Defined in: [lib/control.ts:2049](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2049)

附件类型：image 图片、file 普通文件

***

### url?

> `optional` **url?**: `string`

Defined in: [lib/control.ts:2053](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2053)

资源地址（图片地址或文件链接）
