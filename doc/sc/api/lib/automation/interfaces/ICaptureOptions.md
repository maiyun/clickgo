[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/automation](../index.md) / ICaptureOptions

# Interface: ICaptureOptions

Defined in: [lib/automation/types.ts:196](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L196)

窗体截屏选项

## Properties

### format?

> `optional` **format?**: `"jpeg"` \| `"png"` \| `"webp"`

Defined in: [lib/automation/types.ts:200](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L200)

输出图片格式，默认 'png'

***

### includePointer?

> `optional` **includePointer?**: `boolean`

Defined in: [lib/automation/types.ts:198](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L198)

是否把当前可见虚拟指针与高亮框叠入截图，默认 false

***

### quality?

> `optional` **quality?**: `number`

Defined in: [lib/automation/types.ts:202](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L202)

有损格式压缩质量（0.1-1），默认 0.92

***

### scale?

> `optional` **scale?**: `number`

Defined in: [lib/automation/types.ts:204](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L204)

渲染缩放倍率，默认不超过 2
