[**Documents for clickgo**](../../../index.md)

***

[Documents for clickgo](../../../index.md) / [lib/control](../index.md) / IChatMessage

# Interface: IChatMessage

Defined in: [lib/control.ts:2188](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2188)

通用聊天消息项（覆盖人-人 IM、AI 对话与 AI 转人工混排）

## Properties

### actions?

> `optional` **actions?**: [`IChatSystemAction`](IChatSystemAction.md)[]

Defined in: [lib/control.ts:2237](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2237)

居中系统消息的行内动作

***

### attachments?

> `optional` **attachments?**: [`IChatAttachment`](IChatAttachment.md)[]

Defined in: [lib/control.ts:2212](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2212)

附带图片与文件附件列表

***

### collapsible?

> `optional` **collapsible?**: `boolean`

Defined in: [lib/control.ts:2214](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2214)

单条覆写是否允许超长自动折叠

***

### content?

> `optional` **content?**: `string`

Defined in: [lib/control.ts:2198](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2198)

消息正文或 Markdown

***

### cost?

> `optional` **cost?**: `string`

Defined in: [lib/control.ts:2241](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2241)

已格式化的成本文本

***

### data?

> `optional` **data?**: `Record`\<`string`, `unknown`\>

Defined in: [lib/control.ts:2245](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2245)

透传给业务插槽或事件的自定义扩展数据

***

### error?

> `optional` **error?**: `object`

Defined in: [lib/control.ts:2227](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2227)

错误或审核拦截诊断详情

#### code?

> `optional` **code?**: `string`

#### label?

> `optional` **label?**: `string`

#### message

> **message**: `string`

#### model?

> `optional` **model?**: `string`

#### moderated?

> `optional` **moderated?**: `boolean`

#### requestId?

> `optional` **requestId?**: `string`

#### status?

> `optional` **status?**: `string` \| `number`

***

### id

> **id**: `string`

Defined in: [lib/control.ts:2190](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2190)

稳定唯一消息 ID

***

### incomplete?

> `optional` **incomplete?**: `object`

Defined in: [lib/control.ts:2222](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2222)

上游非正常结束/截断提示标签

#### label

> **label**: `string`

#### type?

> `optional` **type?**: `"danger"` \| `"info"` \| `"warning"`

***

### process?

> `optional` **process?**: [`IChatProcess`](IChatProcess.md)

Defined in: [lib/control.ts:2220](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2220)

聚合过程块数据（type='process' 时使用）

***

### reasoning?

> `optional` **reasoning?**: `string`

Defined in: [lib/control.ts:2216](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2216)

附着思考过程文本

***

### requestId?

> `optional` **requestId?**: `string`

Defined in: [lib/control.ts:2243](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2243)

请求追踪 ID

***

### sender?

> `optional` **sender?**: [`IChatSender`](IChatSender.md)

Defined in: [lib/control.ts:2202](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2202)

发送方信息

***

### showAvatar?

> `optional` **showAvatar?**: `boolean`

Defined in: [lib/control.ts:2204](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2204)

单条覆写是否显示头像

***

### showName?

> `optional` **showName?**: `boolean`

Defined in: [lib/control.ts:2206](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2206)

单条覆写是否显示昵称

***

### side

> **side**: `"center"` \| `"self"` \| `"peer"`

Defined in: [lib/control.ts:2192](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2192)

排列侧：self 右侧本人、peer 左侧对方/AI、center 居中系统提示

***

### status?

> `optional` **status?**: `"sending"` \| `"sent"` \| `"failed"`

Defined in: [lib/control.ts:2210](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2210)

消息发送状态：sending 发送中、sent 已发送、failed 发送失败

***

### streaming?

> `optional` **streaming?**: `boolean`

Defined in: [lib/control.ts:2200](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2200)

是否正在流式输出中（开启后自动节流 Markdown 渲染并显示流式光标）

***

### time?

> `optional` **time?**: `string` \| `number`

Defined in: [lib/control.ts:2208](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2208)

发送时间（Unix 秒时间戳或已格式化字符串）

***

### token?

> `optional` **token?**: [`IChatToken`](IChatToken.md)

Defined in: [lib/control.ts:2239](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2239)

Token 统计

***

### tools?

> `optional` **tools?**: [`IChatToolCall`](IChatToolCall.md)[]

Defined in: [lib/control.ts:2218](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2218)

关联工具调用列表

***

### type?

> `optional` **type?**: `"error"` \| `"system"` \| `"text"` \| `"reasoning"` \| `"tool"` \| `"markdown"` \| `"process"` \| `"custom"`

Defined in: [lib/control.ts:2194](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2194)

内容类型：text 纯文本、markdown 富文本、system 系统消息、tool 工具调用块、reasoning 独立思考块、process 聚合过程块、error 错误诊断、custom 业务自定义插槽

***

### variant?

> `optional` **variant?**: `"flat"` \| `"bubble"`

Defined in: [lib/control.ts:2196](https://github.com/maiyun/clickgo/blob/master/dist/lib/control.ts#L2196)

单条展示形态覆写：bubble 气泡、flat 无气泡宽幅
