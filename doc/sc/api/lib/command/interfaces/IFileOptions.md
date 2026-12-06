[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/command](../index.md) / IFileOptions

# Interface: IFileOptions

Defined in: [lib/command/file.ts:12](https://github.com/maiyun/clickgo/blob/master/dist/lib/command/file.ts#L12)

发布的是已生成 Blob，不读取路径、不上传或重新生成文件

## Properties

### fileName

> **fileName**: `string`

Defined in: [lib/command/file.ts:13](https://github.com/maiyun/clickgo/blob/master/dist/lib/command/file.ts#L13)

***

### mimeType?

> `optional` **mimeType?**: `string`

Defined in: [lib/command/file.ts:15](https://github.com/maiyun/clickgo/blob/master/dist/lib/command/file.ts#L15)

默认使用 Blob.type；为空时使用 application/octet-stream
