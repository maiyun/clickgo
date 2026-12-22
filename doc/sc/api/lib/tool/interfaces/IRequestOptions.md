[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/tool](../index.md) / IRequestOptions

# Interface: IRequestOptions

Defined in: [lib/tool.ts:922](https://github.com/maiyun/clickgo/blob/master/dist/lib/tool.ts#L922)

请求选项

## Properties

### body?

> `optional` **body?**: `FormData`

Defined in: [lib/tool.ts:925](https://github.com/maiyun/clickgo/blob/master/dist/lib/tool.ts#L925)

***

### credentials?

> `optional` **credentials?**: `boolean`

Defined in: [lib/tool.ts:923](https://github.com/maiyun/clickgo/blob/master/dist/lib/tool.ts#L923)

***

### end?

> `optional` **end?**: () => `void` \| `Promise`\<`void`\>

Defined in: [lib/tool.ts:934](https://github.com/maiyun/clickgo/blob/master/dist/lib/tool.ts#L934)

#### Returns

`void` \| `Promise`\<`void`\>

***

### error?

> `optional` **error?**: () => `void` \| `Promise`\<`void`\>

Defined in: [lib/tool.ts:937](https://github.com/maiyun/clickgo/blob/master/dist/lib/tool.ts#L937)

#### Returns

`void` \| `Promise`\<`void`\>

***

### headers?

> `optional` **headers?**: `HeadersInit`

Defined in: [lib/tool.ts:928](https://github.com/maiyun/clickgo/blob/master/dist/lib/tool.ts#L928)

***

### load?

> `optional` **load?**: (`res`) => `void` \| `Promise`\<`void`\>

Defined in: [lib/tool.ts:936](https://github.com/maiyun/clickgo/blob/master/dist/lib/tool.ts#L936)

#### Parameters

##### res

`any`

#### Returns

`void` \| `Promise`\<`void`\>

***

### method?

> `optional` **method?**: `"GET"` \| `"POST"`

Defined in: [lib/tool.ts:924](https://github.com/maiyun/clickgo/blob/master/dist/lib/tool.ts#L924)

***

### progress?

> `optional` **progress?**: (`loaded`, `total`) => `void` \| `Promise`\<`void`\>

Defined in: [lib/tool.ts:935](https://github.com/maiyun/clickgo/blob/master/dist/lib/tool.ts#L935)

#### Parameters

##### loaded

`number`

##### total

`number`

#### Returns

`void` \| `Promise`\<`void`\>

***

### responseType?

> `optional` **responseType?**: `XMLHttpRequestResponseType`

Defined in: [lib/tool.ts:927](https://github.com/maiyun/clickgo/blob/master/dist/lib/tool.ts#L927)

***

### start?

> `optional` **start?**: (`total`) => `void` \| `Promise`\<`void`\>

Defined in: [lib/tool.ts:933](https://github.com/maiyun/clickgo/blob/master/dist/lib/tool.ts#L933)

#### Parameters

##### total

`number`

#### Returns

`void` \| `Promise`\<`void`\>

***

### timeout?

> `optional` **timeout?**: `number`

Defined in: [lib/tool.ts:926](https://github.com/maiyun/clickgo/blob/master/dist/lib/tool.ts#L926)

***

### uploadEnd?

> `optional` **uploadEnd?**: () => `void` \| `Promise`\<`void`\>

Defined in: [lib/tool.ts:932](https://github.com/maiyun/clickgo/blob/master/dist/lib/tool.ts#L932)

#### Returns

`void` \| `Promise`\<`void`\>

***

### uploadProgress?

> `optional` **uploadProgress?**: (`loaded`, `total`) => `void` \| `Promise`\<`void`\>

Defined in: [lib/tool.ts:931](https://github.com/maiyun/clickgo/blob/master/dist/lib/tool.ts#L931)

#### Parameters

##### loaded

`number`

##### total

`number`

#### Returns

`void` \| `Promise`\<`void`\>

***

### uploadStart?

> `optional` **uploadStart?**: (`total`) => `void` \| `Promise`\<`void`\>

Defined in: [lib/tool.ts:930](https://github.com/maiyun/clickgo/blob/master/dist/lib/tool.ts#L930)

#### Parameters

##### total

`number`

#### Returns

`void` \| `Promise`\<`void`\>
