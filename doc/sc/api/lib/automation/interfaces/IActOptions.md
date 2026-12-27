[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/automation](../index.md) / IActOptions

# Interface: IActOptions

Defined in: [lib/automation/types.ts:133](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L133)

单步通用 UI 动作配置

## Properties

### action?

> `optional` **action?**: [`TAction`](../type-aliases/TAction.md)

Defined in: [lib/automation/types.ts:135](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L135)

原子动作类型；默认根据参数自动推断（传 text -> type、传 key -> press、传 toRef/toX/dx/dy -> drag、传 direction -> scroll，其余 -> click）

***

### clear?

> `optional` **clear?**: `boolean`

Defined in: [lib/automation/types.ts:147](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L147)

action="type" 时是否在输入前先清空原内容，默认 true

***

### direction?

> `optional` **direction?**: [`TScrollDirection`](../type-aliases/TScrollDirection.md)

Defined in: [lib/automation/types.ts:165](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L165)

action="scroll" 时的滚动方向，默认 down

***

### distance?

> `optional` **distance?**: `number`

Defined in: [lib/automation/types.ts:167](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L167)

action="scroll" 时的滚动像素距离，默认 320

***

### duration?

> `optional` **duration?**: `number`

Defined in: [lib/automation/types.ts:175](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L175)

虚拟指针移动动画时长（毫秒），默认 380；0 表示无动画立即执行

***

### dx?

> `optional` **dx?**: `number`

Defined in: [lib/automation/types.ts:161](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L161)

action="drag" 时的相对横向位移（像素）

***

### dy?

> `optional` **dy?**: `number`

Defined in: [lib/automation/types.ts:163](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L163)

action="drag" 时的相对纵向位移（像素）

***

### enter?

> `optional` **enter?**: `boolean`

Defined in: [lib/automation/types.ts:149](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L149)

action="type" 时输入完成后是否按下 Enter 键，默认 false

***

### key?

> `optional` **key?**: `string`

Defined in: [lib/automation/types.ts:151](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L151)

action="press" 时按下的键名（如 Enter、Escape、Tab、ArrowDown、Control+a）

***

### name?

> `optional` **name?**: `string`

Defined in: [lib/automation/types.ts:139](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L139)

按可读名称定位元素（ref 的替代方式，支持精确与忽略大小写匹配）

***

### reason?

> `optional` **reason?**: `string`

Defined in: [lib/automation/types.ts:171](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L171)

命中 ai-danger 时附加在确认框中的业务原因说明

***

### ref?

> `optional` **ref?**: `string`

Defined in: [lib/automation/types.ts:137](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L137)

快照分配的元素引用（优先，如 "e12"）

***

### showPointer?

> `optional` **showPointer?**: `boolean`

Defined in: [lib/automation/types.ts:173](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L173)

是否展示虚拟指针移动与高亮框，默认 true

***

### signal?

> `optional` **signal?**: `AbortSignal`

Defined in: [lib/automation/types.ts:177](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L177)

外部取消信号

***

### text?

> `optional` **text?**: `string`

Defined in: [lib/automation/types.ts:145](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L145)

action="type" 时要输入的文本

***

### timeout?

> `optional` **timeout?**: `number`

Defined in: [lib/automation/types.ts:169](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L169)

action="wait" 时的等待超时毫秒数（默认 5000）或纯延时毫秒数

***

### toName?

> `optional` **toName?**: `string`

Defined in: [lib/automation/types.ts:155](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L155)

action="drag" 时的目标元素名称

***

### toRef?

> `optional` **toRef?**: `string`

Defined in: [lib/automation/types.ts:153](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L153)

action="drag" 时的目标元素引用

***

### toX?

> `optional` **toX?**: `number`

Defined in: [lib/automation/types.ts:157](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L157)

action="drag" 时的目标视口 X 坐标

***

### toY?

> `optional` **toY?**: `number`

Defined in: [lib/automation/types.ts:159](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L159)

action="drag" 时的目标视口 Y 坐标

***

### x?

> `optional` **x?**: `number`

Defined in: [lib/automation/types.ts:141](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L141)

视口 X 坐标（可选，配合 y 直接基于坐标执行 click/dblclick/rightclick/hover/drag/scroll）

***

### y?

> `optional` **y?**: `number`

Defined in: [lib/automation/types.ts:143](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L143)

视口 Y 坐标
