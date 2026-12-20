[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/form](../index.md) / ISuperConfirmOptions

# Interface: ISuperConfirmOptions

Defined in: [lib/form/system.ts:27](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/system.ts#L27)

系统级高危询问框的可选配置（全部省略时与旧签名完全兼容）

## Properties

### cancelText?

> `optional` **cancelText?**: `string`

Defined in: [lib/form/system.ts:33](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/system.ts#L33)

可选取消按钮文案，省略时沿用当前语种默认 cancel 文案

***

### danger?

> `optional` **danger?**: `boolean`

Defined in: [lib/form/system.ts:35](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/system.ts#L35)

是否按高危警示态渲染标题与确认按钮

***

### okText?

> `optional` **okText?**: `string`

Defined in: [lib/form/system.ts:31](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/system.ts#L31)

可选确认按钮文案，省略时沿用当前语种默认 ok 文案

***

### signal?

> `optional` **signal?**: `AbortSignal`

Defined in: [lib/form/system.ts:37](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/system.ts#L37)

外部取消信号，触发时立即关闭弹窗并返回 false

***

### title?

> `optional` **title?**: `string`

Defined in: [lib/form/system.ts:29](https://github.com/maiyun/clickgo/blob/master/dist/lib/form/system.ts#L29)

可选标题栏文本，省略时隐藏标题栏
