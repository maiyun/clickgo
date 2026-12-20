[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/automation](../index.md) / ICaptureOptions

# Interface: ICaptureOptions

Defined in: [lib/automation/types.ts:174](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L174)

窗体截屏选项

## Properties

### format?

> `optional` **format?**: `"jpeg"` \| `"png"` \| `"webp"`

Defined in: [lib/automation/types.ts:178](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L178)

输出图片格式，默认 'png'

***

### includePointer?

> `optional` **includePointer?**: `boolean`

Defined in: [lib/automation/types.ts:176](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L176)

是否把当前可见虚拟指针与高亮框叠入截图，默认 false

***

### quality?

> `optional` **quality?**: `number`

Defined in: [lib/automation/types.ts:180](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L180)

有损格式压缩质量（0.1-1），默认 0.92

***

### scale?

> `optional` **scale?**: `number`

Defined in: [lib/automation/types.ts:182](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L182)

渲染缩放倍率，默认不超过 2
