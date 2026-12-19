[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/control](../index.md) / IChatAttachment

# Interface: IChatAttachment

Defined in: [lib/control.ts:1934](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1934)

聊天附件/图片项（发送前预览与发送后展示共用）

## Properties

### id

> **id**: `string`

Defined in: [lib/control.ts:1936](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1936)

唯一标识

***

### name

> **name**: `string`

Defined in: [lib/control.ts:1940](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1940)

文件或图片展示名称

***

### size?

> `optional` **size?**: `number`

Defined in: [lib/control.ts:1944](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1944)

可选文件字节大小

***

### status?

> `optional` **status?**: `"error"` \| `"uploading"` \| `"ready"`

Defined in: [lib/control.ts:1946](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1946)

可选上传状态

***

### type

> **type**: `"image"` \| `"file"`

Defined in: [lib/control.ts:1938](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1938)

附件类型：image 图片、file 普通文件

***

### url?

> `optional` **url?**: `string`

Defined in: [lib/control.ts:1942](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L1942)

资源地址（图片地址或文件链接）
