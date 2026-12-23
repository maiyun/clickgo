[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/host](../index.md) / getMode

# Function: getMode()

> **getMode**(): [`THostMode`](../type-aliases/THostMode.md)

Defined in: [lib/host.ts:121](https://github.com/maiyun/clickgo/blob/master/dist/lib/host.ts#L121)

获取当前宿主运行形态；未显式覆写时按 Native 环境与当前是否挂载系统任务栏动态推导

## Returns

[`THostMode`](../type-aliases/THostMode.md)

standalone（独立网页）、native（桌面壳）或 desktop（挂载系统任务栏的桌面环境）
