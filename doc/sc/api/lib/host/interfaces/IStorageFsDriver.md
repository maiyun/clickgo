[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/host](../index.md) / IStorageFsDriver

# Interface: IStorageFsDriver

Defined in: [lib/host/types.ts:94](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L94)

/storage/ 根目录的文件系统驱动，路径为去除 /storage 前缀后的 / 开头标准路径

## Methods

### chmod()?

> `optional` **chmod**(`ctx`, `path`, `mod`): `Promise`\<`boolean`\>

Defined in: [lib/host/types.ts:112](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L112)

#### Parameters

##### ctx

[`IHostContext`](IHostContext.md)

##### path

`string`

##### mod

`string` \| `number`

#### Returns

`Promise`\<`boolean`\>

***

### copyFile()?

> `optional` **copyFile**(`ctx`, `src`, `dest`): `Promise`\<`boolean`\>

Defined in: [lib/host/types.ts:115](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L115)

#### Parameters

##### ctx

[`IHostContext`](IHostContext.md)

##### src

`string`

##### dest

`string`

#### Returns

`Promise`\<`boolean`\>

***

### getContent()?

> `optional` **getContent**(`ctx`, `path`, `options?`): `Promise`\<`string` \| `Blob` \| `null`\>

Defined in: [lib/host/types.ts:95](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L95)

#### Parameters

##### ctx

[`IHostContext`](IHostContext.md)

##### path

`string`

##### options?

###### encoding?

`BufferEncoding`

###### end?

`number`

###### progress?

(`loaded`, `total`) => `void` \| `Promise`\<`void`\>

###### start?

`number`

#### Returns

`Promise`\<`string` \| `Blob` \| `null`\>

***

### mkdir()?

> `optional` **mkdir**(`ctx`, `path`, `mode?`): `Promise`\<`boolean`\>

Defined in: [lib/host/types.ts:110](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L110)

#### Parameters

##### ctx

[`IHostContext`](IHostContext.md)

##### path

`string`

##### mode?

`number`

#### Returns

`Promise`\<`boolean`\>

***

### putContent()?

> `optional` **putContent**(`ctx`, `path`, `data`, `options?`): `Promise`\<`boolean`\>

Defined in: [lib/host/types.ts:101](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L101)

#### Parameters

##### ctx

[`IHostContext`](IHostContext.md)

##### path

`string`

##### data

`string` \| `Blob`

##### options?

###### encoding?

`BufferEncoding` \| `null`

###### flag?

`string` \| `number`

###### mode?

`string` \| `number`

#### Returns

`Promise`\<`boolean`\>

***

### readDir()?

> `optional` **readDir**(`ctx`, `path`, `encoding?`): `Promise`\<[`IDirent`](../../fs/interfaces/IDirent.md)[]\>

Defined in: [lib/host/types.ts:114](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L114)

#### Parameters

##### ctx

[`IHostContext`](IHostContext.md)

##### path

`string`

##### encoding?

`BufferEncoding`

#### Returns

`Promise`\<[`IDirent`](../../fs/interfaces/IDirent.md)[]\>

***

### readLink()?

> `optional` **readLink**(`ctx`, `path`, `encoding?`): `Promise`\<`string` \| `null`\>

Defined in: [lib/host/types.ts:106](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L106)

#### Parameters

##### ctx

[`IHostContext`](IHostContext.md)

##### path

`string`

##### encoding?

`BufferEncoding`

#### Returns

`Promise`\<`string` \| `null`\>

***

### rename()?

> `optional` **rename**(`ctx`, `oldPath`, `newPath`): `Promise`\<`boolean`\>

Defined in: [lib/host/types.ts:113](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L113)

#### Parameters

##### ctx

[`IHostContext`](IHostContext.md)

##### oldPath

`string`

##### newPath

`string`

#### Returns

`Promise`\<`boolean`\>

***

### rmdir()?

> `optional` **rmdir**(`ctx`, `path`): `Promise`\<`boolean`\>

Defined in: [lib/host/types.ts:111](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L111)

#### Parameters

##### ctx

[`IHostContext`](IHostContext.md)

##### path

`string`

#### Returns

`Promise`\<`boolean`\>

***

### stats()?

> `optional` **stats**(`ctx`, `path`): `Promise`\<[`IStats`](../../fs/interfaces/IStats.md) \| `null`\>

Defined in: [lib/host/types.ts:109](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L109)

#### Parameters

##### ctx

[`IHostContext`](IHostContext.md)

##### path

`string`

#### Returns

`Promise`\<[`IStats`](../../fs/interfaces/IStats.md) \| `null`\>

***

### symlink()?

> `optional` **symlink**(`ctx`, `filePath`, `linkPath`, `type?`): `Promise`\<`boolean`\>

Defined in: [lib/host/types.ts:107](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L107)

#### Parameters

##### ctx

[`IHostContext`](IHostContext.md)

##### filePath

`string`

##### linkPath

`string`

##### type?

`"file"` \| `"dir"` \| `"junction"`

#### Returns

`Promise`\<`boolean`\>

***

### unlink()?

> `optional` **unlink**(`ctx`, `path`): `Promise`\<`boolean`\>

Defined in: [lib/host/types.ts:108](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L108)

#### Parameters

##### ctx

[`IHostContext`](IHostContext.md)

##### path

`string`

#### Returns

`Promise`\<`boolean`\>
