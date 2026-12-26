[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/automation](../index.md) / IActOptions

# Interface: IActOptions

Defined in: [lib/automation/types.ts:127](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L127)

执行单个语义动作的选项

## Properties

### action?

> `optional` **action?**: [`TAction`](../type-aliases/TAction.md)

Defined in: [lib/automation/types.ts:129](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L129)

动作类型；省略时按控件类型自动推断（button->click，text->input，select->select，switch/check->toggle，其余->read）

***

### clear?

> `optional` **clear?**: `boolean`

Defined in: [lib/automation/types.ts:139](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L139)

下拉选择时是否先清空当前已选项

***

### duration?

> `optional` **duration?**: `number`

Defined in: [lib/automation/types.ts:145](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L145)

指针移动动画时长（毫秒），0 表示瞬间完成，默认 420

***

### label?

> `optional` **label?**: `string`

Defined in: [lib/automation/types.ts:137](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L137)

下拉选择或页签切换时按展示标签匹配

***

### name?

> `optional` **name?**: `string`

Defined in: [lib/automation/types.ts:133](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L133)

控件语义名称（ai-name），与 ref 二选一

***

### reason?

> `optional` **reason?**: `string`

Defined in: [lib/automation/types.ts:149](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L149)

高危操作的自定义确认说明（不能覆盖/取消控件本身的 ai-danger 拦截）

***

### ref?

> `optional` **ref?**: `string`

Defined in: [lib/automation/types.ts:131](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L131)

快照分配的引用（如 "e1"），与 name 二选一

***

### scrollDirection?

> `optional` **scrollDirection?**: [`TScrollDirection`](../type-aliases/TScrollDirection.md)

Defined in: [lib/automation/types.ts:141](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L141)

滚动方向（action='scroll' 时生效，默认 'down'）

***

### scrollDistance?

> `optional` **scrollDistance?**: `number`

Defined in: [lib/automation/types.ts:143](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L143)

滚动像素距离（action='scroll' 时生效，默认 240）

***

### showPointer?

> `optional` **showPointer?**: `boolean`

Defined in: [lib/automation/types.ts:147](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L147)

是否启用虚拟指针与高亮视觉反馈，默认 true

***

### signal?

> `optional` **signal?**: `AbortSignal`

Defined in: [lib/automation/types.ts:151](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L151)

取消信号

***

### value?

> `optional` **value?**: `string` \| `number` \| `boolean` \| `string`[]

Defined in: [lib/automation/types.ts:135](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L135)

输入文本、数值、下拉选值、多选值数组或开关目标布尔值
