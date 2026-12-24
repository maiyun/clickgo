[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/control](../index.md) / AbstractControl

# Abstract Class: AbstractControl

Defined in: [lib/control.ts:144](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L144)

控件的抽象类

## Constructors

### Constructor

> **new AbstractControl**(): `AbstractControl`

#### Returns

`AbstractControl`

## Properties

### emits

> `readonly` **emits**: `Record`\<`string`, `null` \| ((`payload`) => `boolean`)\> = `{}`

Defined in: [lib/control.ts:396](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L396)

组件参数，由用户定义重写

***

### packageFiles

> `readonly` **packageFiles**: `Record`\<`string`, `Blob` \| `string`\> = `{}`

Defined in: [lib/control.ts:390](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L390)

组件内部文件，由系统重写

***

### props

> `readonly` **props**: `object` = `{}`

Defined in: [lib/control.ts:393](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L393)

组件参数，由用户定义重写

***

### slots

> `readonly` **slots**: `Record`\<`string`, () => `any`[]\> = `{}`

Defined in: [lib/control.ts:399](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L399)

组件的子插槽

## Accessors

### alignHComp

#### Get Signature

> **get** **alignHComp**(): `string` \| `undefined`

Defined in: [lib/control.ts:296](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L296)

获取 alignH 的 css 属性模式，请确保 props.alignH 存在

##### Returns

`string` \| `undefined`

***

### alignVComp

#### Get Signature

> **get** **alignVComp**(): `string` \| `undefined`

Defined in: [lib/control.ts:318](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L318)

获取 alignH 的 css 属性模式，请确保 props.alignH 存在

##### Returns

`string` \| `undefined`

***

### classPrepend

#### Get Signature

> **get** **classPrepend**(): (`cla`) => `string`

Defined in: [lib/control.ts:282](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L282)

layout 中 :class 的转义

##### Returns

(`cla`) => `string`

***

### controlName

#### Get Signature

> **get** **controlName**(): `string`

Defined in: [lib/control.ts:161](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L161)

当前的控件名称

##### Returns

`string`

***

### element

#### Get Signature

> **get** **element**(): `HTMLElement`

Defined in: [lib/control.ts:191](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L191)

获取当前的 HTML DOM

##### Returns

`HTMLElement`

***

### filename

#### Get Signature

> **get** **filename**(): `string`

Defined in: [lib/control.ts:147](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L147)

当前文件在包内的路径

##### Returns

`string`

***

### findex

#### Get Signature

> **get** **findex**(): `number`

Defined in: [lib/control.ts:155](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L155)

当前的窗体创建的位数

##### Returns

`number`

***

### fl

#### Get Signature

> **get** **fl**(): (`key`, `data?`) => `string`

Defined in: [lib/control.ts:272](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L272)

获取窗体语言内容

##### Returns

(`key`, `data?`) => `string`

***

### formFocus

#### Get Signature

> **get** **formFocus**(): `boolean`

Defined in: [lib/control.ts:228](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L228)

当前窗体是否有焦点

##### Returns

`boolean`

***

### formId

#### Get Signature

> **get** **formId**(): `string`

Defined in: [lib/control.ts:173](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L173)

当前组件所在的窗体 ID

##### Returns

`string`

***

### hasSlot

#### Get Signature

> **get** **hasSlot**(): (`name`) => `boolean`

Defined in: [lib/control.ts:428](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L428)

判断指定插槽是否存在可渲染内容（非空白文本、元素、组件或非空片段），忽略注释与空文本

##### Returns

按插槽名判断是否存在可见内容的函数

(`name`) => `boolean`

***

### l

#### Get Signature

> **get** **l**(): (`key`, `data?`) => `string`

Defined in: [lib/control.ts:251](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L251)

获取语言内容

##### Returns

(`key`, `data?`) => `string`

***

### locale

#### Get Signature

> **get** **locale**(): `string`

Defined in: [lib/control.ts:233](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L233)

获取当前语言名

##### Returns

`string`

***

### localeDirection

#### Get Signature

> **get** **localeDirection**(): `"ltr"` \| `"rtl"`

Defined in: [lib/control.ts:244](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L244)

当前语言的书写方向

##### Returns

`"ltr"` \| `"rtl"`

***

### localeTag

#### Get Signature

> **get** **localeTag**(): `string`

Defined in: [lib/control.ts:239](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L239)

当前语言的标准 HTML lang 标签

##### Returns

`string`

***

### nextTick

#### Get Signature

> **get** **nextTick**(): () => `Promise`\<`void`\>

Defined in: [lib/control.ts:361](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L361)

等待渲染

##### Returns

() => `Promise`\<`void`\>

***

### parent

#### Get Signature

> **get** **parent**(): `AbstractControl` & [`AbstractForm`](../../form/classes/AbstractForm.md) & `Record`\<`string`, `any`\>

Defined in: [lib/control.ts:477](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L477)

获取上层控件

##### Returns

`AbstractControl` & [`AbstractForm`](../../form/classes/AbstractForm.md) & `Record`\<`string`, `any`\>

***

### parentByAccess

#### Get Signature

> **get** **parentByAccess**(): (`name`, `val`) => `AbstractControl` & `Record`\<`string`, `any`\> \| `null`

Defined in: [lib/control.ts:502](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L502)

根据 control access 查询上层控件

##### Returns

(`name`, `val`) => `AbstractControl` & `Record`\<`string`, `any`\> \| `null`

***

### parentByName

#### Get Signature

> **get** **parentByName**(): (`controlName`) => `AbstractControl` & `Record`\<`string`, `any`\> \| `null`

Defined in: [lib/control.ts:484](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L484)

根据 control name 查询上层控件

##### Returns

(`controlName`) => `AbstractControl` & `Record`\<`string`, `any`\> \| `null`

***

### path

#### Get Signature

> **get** **path**(): `string`

Defined in: [lib/control.ts:179](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L179)

当前控件所在运行窗体的包内路径不以 / 结尾

##### Returns

`string`

***

### prep

#### Get Signature

> **get** **prep**(): `string`

Defined in: [lib/control.ts:185](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L185)

样式独占前缀

##### Returns

`string`

***

### propArray

#### Get Signature

> **get** **propArray**(): (`name`) => `any`[]

Defined in: [lib/control.ts:459](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L459)

获取 props 中的 array 类型的值

##### Returns

(`name`) => `any`[]

***

### propBoolean

#### Get Signature

> **get** **propBoolean**(): (`name`) => `boolean`

Defined in: [lib/control.ts:438](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L438)

获取 props 中的 boolean 类型的值

##### Returns

(`name`) => `boolean`

***

### propInt

#### Get Signature

> **get** **propInt**(): (`name`) => `number`

Defined in: [lib/control.ts:452](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L452)

获取 props 中的 int 类型的值

##### Returns

(`name`) => `number`

***

### propNumber

#### Get Signature

> **get** **propNumber**(): (`name`) => `number`

Defined in: [lib/control.ts:445](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L445)

获取 props 中的 number 类型的值

##### Returns

(`name`) => `number`

***

### refs

#### Get Signature

> **get** **refs**(): `Record`\<`string`, `HTMLElement` & `AbstractControl` & `Record`\<`string`, `any`\>\>

Defined in: [lib/control.ts:354](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L354)

获取 refs 情况

##### Returns

`Record`\<`string`, `HTMLElement` & `AbstractControl` & `Record`\<`string`, `any`\>\>

***

### rootControl

#### Get Signature

> **get** **rootControl**(): `AbstractControl` & `Record`\<`string`, `any`\> \| `null`

Defined in: [lib/control.ts:221](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L221)

当前组件如果在开发控件层面被包裹了，则可以获取到包裹他的组件对象

##### Returns

`AbstractControl` & `Record`\<`string`, `any`\> \| `null`

***

### rootForm

#### Get Signature

> **get** **rootForm**(): [`AbstractForm`](../../form/classes/AbstractForm.md) & `Record`\<`string`, `any`\>

Defined in: [lib/control.ts:202](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L202)

当前控件所在窗体的窗体对象

##### Returns

[`AbstractForm`](../../form/classes/AbstractForm.md) & `Record`\<`string`, `any`\>

***

### slotsAll

#### Get Signature

> **get** **slotsAll**(): (`name`) => `any`[]

Defined in: [lib/control.ts:402](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L402)

获取某插槽所有子类

##### Returns

(`name`) => `any`[]

***

### taskId

#### Get Signature

> **get** **taskId**(): `string`

Defined in: [lib/control.ts:167](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L167)

当前组件所在的任务 ID

##### Returns

`string`

## Methods

### allowEvent()

> **allowEvent**(`e`): `boolean`

Defined in: [lib/control.ts:369](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L369)

判断当前事件可否执行

#### Parameters

##### e

`PointerEvent` \| `KeyboardEvent`

鼠标、触摸、键盘事件

#### Returns

`boolean`

***

### emit()

> **emit**(`name`, ...`v`): `void`

Defined in: [lib/control.ts:470](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L470)

向上反应事件

#### Parameters

##### name

`string`

事件名

##### v

...`any`

事件值

#### Returns

`void`

***

### onBeforeCreate()

> **onBeforeCreate**(): `void` \| `Promise`\<`void`\>

Defined in: [lib/control.ts:523](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L523)

#### Returns

`void` \| `Promise`\<`void`\>

***

### onBeforeMount()

> **onBeforeMount**(): `void` \| `Promise`\<`void`\>

Defined in: [lib/control.ts:531](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L531)

#### Returns

`void` \| `Promise`\<`void`\>

***

### onBeforeUnmount()

> **onBeforeUnmount**(): `void` \| `Promise`\<`void`\>

Defined in: [lib/control.ts:548](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L548)

#### Returns

`void` \| `Promise`\<`void`\>

***

### onBeforeUpdate()

> **onBeforeUpdate**(): `void` \| `Promise`\<`void`\>

Defined in: [lib/control.ts:540](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L540)

#### Returns

`void` \| `Promise`\<`void`\>

***

### onCreated()

> **onCreated**(): `void` \| `Promise`\<`void`\>

Defined in: [lib/control.ts:527](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L527)

#### Returns

`void` \| `Promise`\<`void`\>

***

### onMounted()

> **onMounted**(): `void` \| `Promise`\<`void`\>

Defined in: [lib/control.ts:536](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L536)

控件挂载好后触发

#### Returns

`void` \| `Promise`\<`void`\>

***

### onUnmounted()

> **onUnmounted**(): `void` \| `Promise`\<`void`\>

Defined in: [lib/control.ts:552](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L552)

#### Returns

`void` \| `Promise`\<`void`\>

***

### onUpdated()

> **onUpdated**(): `void` \| `Promise`\<`void`\>

Defined in: [lib/control.ts:544](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L544)

#### Returns

`void` \| `Promise`\<`void`\>

***

### trigger()

> **trigger**(`name`, `param1?`, `param2?`): `Promise`\<`void`\>

Defined in: [lib/control.ts:380](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L380)

触发系统方法

#### Parameters

##### name

[`TGlobalEvent`](../../core/type-aliases/TGlobalEvent.md)

方法名

##### param1?

`string` \| `boolean` \| `Error`

参数1

##### param2?

`string` = `''`

参数2

#### Returns

`Promise`\<`void`\>

***

### watch()

> **watch**\<`T`, `TK`, `TR`\>(`name`, `cb`, `opt?`): () => `void`

Defined in: [lib/control.ts:340](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L340)

监视变动

#### Type Parameters

##### T

`T` *extends* `AbstractControl`

##### TK

`TK` *extends* `string` \| `number` \| `symbol`

##### TR

`TR`

#### Parameters

##### name

`TK` \| (() => `TR`)

监视的属性或 prop 值

##### cb

(`val`, `old`) => `void` \| `Promise`\<`void`\>

回调

##### opt?

参数

###### deep?

`boolean`

###### immediate?

`boolean`

#### Returns

() => `void`
