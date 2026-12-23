[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/system](../index.md) / IUpdatePromptOptions

# Interface: IUpdatePromptOptions

Defined in: [lib/system/update-prompt.ts:38](https://github.com/maiyun/clickgo/blob/master/dist/lib/system/update-prompt.ts#L38)

内置更新交互流程参数

## Properties

### automatic?

> `optional` **automatic?**: `boolean`

Defined in: [lib/system/update-prompt.ts:40](https://github.com/maiyun/clickgo/blob/master/dist/lib/system/update-prompt.ts#L40)

是否为启动挂载后的自动静默检测（true 时仅发现 available/downloaded 弹窗）；默认 false

***

### beforeInstall?

> `optional` **beforeInstall?**: () => `boolean` \| `Promise`\<`boolean`\>

Defined in: [lib/system/update-prompt.ts:42](https://github.com/maiyun/clickgo/blob/master/dist/lib/system/update-prompt.ts#L42)

安装前执行的业务检查（如未保存确认）；返回 false 时取消安装

#### Returns

`boolean` \| `Promise`\<`boolean`\>

***

### onStatus?

> `optional` **onStatus?**: (`info`) => `void`

Defined in: [lib/system/update-prompt.ts:44](https://github.com/maiyun/clickgo/blob/master/dist/lib/system/update-prompt.ts#L44)

状态变化回调，供业务同步状态栏文案、锁定编辑与放行 onClose

#### Parameters

##### info

[`IUpdatePromptStatus`](IUpdatePromptStatus.md)

#### Returns

`void`
