[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/automation](../index.md) / IStartOptions

# Interface: IStartOptions

Defined in: [lib/automation/types.ts:95](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L95)

启动可视化自动化会话选项

## Properties

### idleTimeout?

> `optional` **idleTimeout?**: `number`

Defined in: [lib/automation/types.ts:99](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L99)

无新动作后自动退出并隐藏指针的空闲毫秒数；0 表示不自动超时，默认 0（MCP 自动启动默认 15000）

***

### label?

> `optional` **label?**: `string`

Defined in: [lib/automation/types.ts:97](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L97)

顶部状态条显示的场景说明

***

### showStatus?

> `optional` **showStatus?**: `boolean`

Defined in: [lib/automation/types.ts:101](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L101)

是否展示顶部状态条与 Esc 接管按钮，默认 true

***

### signal?

> `optional` **signal?**: `AbortSignal`

Defined in: [lib/automation/types.ts:103](https://github.com/maiyun/clickgo/blob/master/dist/lib/automation/types.ts#L103)

外部取消信号
