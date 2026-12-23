[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/host](../index.md) / IWindowDriver

# Interface: IWindowDriver

Defined in: [lib/host/types.ts:181](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L181)

宿主窗口代理驱动（如 Native 无边框实体首窗）

## Methods

### close()

> **close**(`current`): `Promise`\<`boolean`\>

Defined in: [lib/host/types.ts:192](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L192)

#### Parameters

##### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

#### Returns

`Promise`\<`boolean`\>

***

### isManaged()

> **isManaged**(`findex`): `boolean`

Defined in: [lib/host/types.ts:183](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L183)

判断指定序号的窗体是否由外部宿主窗口代理

#### Parameters

##### findex

`number`

#### Returns

`boolean`

***

### isMax()?

> `optional` **isMax**(`current`): `Promise`\<`boolean`\>

Defined in: [lib/host/types.ts:194](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L194)

#### Parameters

##### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

#### Returns

`Promise`\<`boolean`\>

***

### max()

> **max**(`current`): `Promise`\<`boolean`\>

Defined in: [lib/host/types.ts:185](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L185)

#### Parameters

##### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

#### Returns

`Promise`\<`boolean`\>

***

### maximizable()

> **maximizable**(`current`, `val`): `Promise`\<`boolean`\>

Defined in: [lib/host/types.ts:190](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L190)

#### Parameters

##### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

##### val

`boolean`

#### Returns

`Promise`\<`boolean`\>

***

### min()

> **min**(`current`): `Promise`\<`boolean`\>

Defined in: [lib/host/types.ts:184](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L184)

#### Parameters

##### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

#### Returns

`Promise`\<`boolean`\>

***

### minSize()

> **minSize**(`current`, `width`, `height`): `Promise`\<`boolean`\>

Defined in: [lib/host/types.ts:189](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L189)

#### Parameters

##### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

##### width

`number`

##### height

`number`

#### Returns

`Promise`\<`boolean`\>

***

### on()

> **on**(`current`, `event`, `handler`, `formId?`): `void`

Defined in: [lib/host/types.ts:195](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L195)

#### Parameters

##### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

##### event

`"close-request"` \| `"maximize"` \| `"unmaximize"`

##### handler

() => `void`

##### formId?

`string`

#### Returns

`void`

***

### restore()

> **restore**(`current`): `Promise`\<`boolean`\>

Defined in: [lib/host/types.ts:187](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L187)

#### Parameters

##### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

#### Returns

`Promise`\<`boolean`\>

***

### setTitle()?

> `optional` **setTitle**(`current`, `title`): `Promise`\<`boolean`\>

Defined in: [lib/host/types.ts:193](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L193)

#### Parameters

##### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

##### title

`string`

#### Returns

`Promise`\<`boolean`\>

***

### size()

> **size**(`current`, `width`, `height`, `center?`): `Promise`\<`boolean`\>

Defined in: [lib/host/types.ts:188](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L188)

#### Parameters

##### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

##### width

`number`

##### height

`number`

##### center?

`boolean`

#### Returns

`Promise`\<`boolean`\>

***

### startDragging()

> **startDragging**(`current`): `Promise`\<`boolean`\>

Defined in: [lib/host/types.ts:191](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L191)

#### Parameters

##### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

#### Returns

`Promise`\<`boolean`\>

***

### unmaximize()

> **unmaximize**(`current`): `Promise`\<`boolean`\>

Defined in: [lib/host/types.ts:186](https://github.com/maiyun/clickgo/blob/master/dist/lib/host/types.ts#L186)

#### Parameters

##### current

[`TCurrent`](../../core/type-aliases/TCurrent.md)

#### Returns

`Promise`\<`boolean`\>
