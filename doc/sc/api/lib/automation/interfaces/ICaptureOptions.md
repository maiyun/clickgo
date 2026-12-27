[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/automation](../index.md) / ICaptureOptions

# Interface: ICaptureOptions

Defined in: [lib/automation/types.ts:219](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L219)

窗体截屏选项

## Properties

### format?

> `optional` **format?**: `"jpeg"` \| `"png"` \| `"webp"`

Defined in: [lib/automation/types.ts:223](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L223)

输出图片格式，默认 'png'

***

### includeDataUrl?

> `optional` **includeDataUrl?**: `boolean`

Defined in: [lib/automation/types.ts:229](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L229)

是否附带 dataUrl（便于页面预览），默认 true

***

### includePointer?

> `optional` **includePointer?**: `boolean`

Defined in: [lib/automation/types.ts:221](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L221)

是否把当前可见虚拟指针与高亮框叠入截图，默认 false

***

### quality?

> `optional` **quality?**: `number`

Defined in: [lib/automation/types.ts:225](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L225)

有损格式压缩质量（0.1-1），默认 0.92

***

### scale?

> `optional` **scale?**: `number`

Defined in: [lib/automation/types.ts:227](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L227)

输出缩放倍率（0.5-2），默认跟随 DPR
