[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/host](../index.md) / IFileDialogDriver

# Interface: IFileDialogDriver

Defined in: [lib/host/types.ts:145](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L145)

文件打开/保存对话框驱动，统一返回完整 ClickGo 标准路径

## Methods

### open()?

> `optional` **open**(`ctx`, `options`): `Promise`\<`string`[] \| `null`\>

Defined in: [lib/host/types.ts:146](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L146)

#### Parameters

##### ctx

[`IHostContext`](IHostContext.md)

##### options

[`IOpenDialogOptions`](IOpenDialogOptions.md)

#### Returns

`Promise`\<`string`[] \| `null`\>

***

### save()?

> `optional` **save**(`ctx`, `options`): `Promise`\<`string` \| `null`\>

Defined in: [lib/host/types.ts:147](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L147)

#### Parameters

##### ctx

[`IHostContext`](IHostContext.md)

##### options

[`ISaveDialogOptions`](ISaveDialogOptions.md)

#### Returns

`Promise`\<`string` \| `null`\>
