[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/host](../index.md) / IFileDialogDriver

# Interface: IFileDialogDriver

Defined in: [lib/host/types.ts:140](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L140)

文件打开/保存对话框驱动，统一返回完整 ClickGo 标准路径

## Methods

### open()?

> `optional` **open**(`ctx`, `options`): `Promise`\<`string`[] \| `null`\>

Defined in: [lib/host/types.ts:141](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L141)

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

Defined in: [lib/host/types.ts:142](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L142)

#### Parameters

##### ctx

[`IHostContext`](IHostContext.md)

##### options

[`ISaveDialogOptions`](ISaveDialogOptions.md)

#### Returns

`Promise`\<`string` \| `null`\>
