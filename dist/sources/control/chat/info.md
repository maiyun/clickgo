通用聊天与 AI 对话组件，同一消息流兼容人-人聊天、纯 AI 对话与 AI 转人工无缝衔接；逐条可定制气泡/宽幅形态、头像、昵称、系统消息、超长折叠、多附件图片、思考过程、配对工具调用卡片与右键菜单。

### 参数

#### messages

`clickgo.control.IChatMessage[]`

消息列表，支持 `self`（右侧本人）、`peer`（左侧对方/AI）与 `center`（居中系统消息）混排；每条消息可独立覆写展示形态（`variant`、`showAvatar`、`showName`）。

#### modelValue

`string`

双向绑定，底部输入框文本内容，默认空串。

#### attachments

`clickgo.control.IChatAttachment[]`

双向绑定，输入区待发送附件/图片预览列表，默认空数组。

#### peerVariant

`'bubble'` | `'flat'`

对方/助手消息的默认展示形态，默认 `'bubble'`（气泡）；AI 后台排障或宽幅文档场景可设为 `'flat'`（无气泡宽幅），单条消息仍可通过 `variant` 覆写。

#### showAvatar

`boolean` | `string`

是否默认显示头像，默认 false；单条消息可通过 `showAvatar` 覆写。

#### showName

`boolean` | `string`

是否默认显示昵称与角色徽标，默认 false；单条消息可通过 `showName` 覆写。

#### showTime

`boolean` | `string`

是否显示消息时间，默认 true。

#### toolMode

`'full'` | `'compact'` | `'hidden'`

工具调用卡片展示模式，默认 `'full'`（完整配对提交参数与返回结果，长 JSON 自动启用原生 `eflow` 滚动）；面向终端用户可设为 `'compact'`（仅展示简洁状态与名称）或 `'hidden'`。

#### showReasoning

`boolean` | `string`

是否展示思考过程折叠块，默认 true；面向终端用户可设为 false。

#### showMeta

`boolean` | `string`

是否展示 Token、成本与 Request ID 元数据，默认 true；面向终端用户可设为 false。

#### collapseLines

`number` | `string`

本人消息超出多少视觉行时默认折叠并显示“展开全文”，默认 `8`；设为 `0` 关闭自动折叠。

#### collapseProcess

`boolean` | `string`

是否自动将同一回合正文前连续的思考（`reasoning`）与多步工具调用（`tool`）聚合为可折叠过程块，默认 `true`。进行中默认展开，正文输出或结束后自动收起为一行摘要，点击可展开查看明细；设为 `false` 恢复逐条平铺。

#### streamThrottle

`number` | `string`

流式消息（`message.streaming = true`）Markdown 渲染节流毫秒数，默认 `60`；设为 `0` 时每次变更立即刷新。

#### interaction

`clickgo.control.IChatInteraction` | `null`

底部内联交互卡片配置（紧贴输入框上方，不遮挡消息流与页面主区域），默认 `null`。支持 `kind: 'confirm'`（普通或高危确认，如 `ai-danger` 审批）与 `kind: 'form'`（单选 `radio`、多选 `checkbox`、单/多行文本输入及“其他”自定义输入）；多字段时默认按 `layout: 'step'` 分步呈现（上一题/下一题 + `1 / N` 指示），选项按可用宽度自适应多列等高排布，也可显式传 `layout: 'all'` 全部平铺展开。

#### loading

`boolean` | `string`

首屏加载状态，默认 false。

#### loadingMore

`boolean` | `string`

顶部加载更早历史消息状态，默认 false。

#### hasMore

`boolean` | `string`

是否存在更早历史消息可供顶部加载，默认 false。

#### pending

`boolean` | `string`

是否在消息流底部显示生成中/输入中动态提示，默认 false。

#### pendingTitle

`string`

底部生成中提示的标题（如 `AI`、`工具`、`客服`），默认空串。

#### pendingText

`string`

底部生成中提示文案，缺省时使用内置多语言默认文案。

#### sending

`boolean` | `string`

是否正在发送中，默认 false。

#### showCancel

`boolean` | `string`

是否将发送按钮切换为终止按钮（用于 AI 生成中主动中止），默认 false。

#### cancelling

`boolean` | `string`

是否正在终止中，默认 false。

#### disabled

`boolean` | `string`

是否禁用底部输入与发送，默认 false。

#### readonly

`boolean` | `string`

只读模式，隐藏底部输入区，默认 false。

#### placeholder

`string`

输入框占位提示，缺省时使用内置多语言默认文案。

#### emptyText

`string`

无消息时的空态提示，缺省时使用内置多语言默认文案。

#### hint

`string`

输入胶囊上方居中的辅助说明文案（如 AI 免责声明），默认空串不显示；也可通过 `#composer-hint` 插槽自定义。

#### attach

`boolean` | `string`

是否启用底部 `+` 选文件按钮以及全区域文件拖拽悬停遮罩，默认 `true`；纯文本对话可设为 `false`。

#### accept

`string`

传给内置文件选择器的 `accept` 过滤条件（如 `image/*,.pdf`），默认空串不限类型。

#### multiple

`boolean` | `string`

内置文件选择器是否允许多选，默认 `true`。

#### maxWidth

`number` | `string`

消息流与输入区内容居中最大宽度，默认 `820`（像素）；设为 `0` 时占满容器。

#### selectable

`boolean` | `string`

是否开启消息正文划选与右键复制（Markdown 透传给内置 `marked` 控件，纯文本消息提供内置复制与全选右键菜单），默认 true。

### 插槽

#### header

可选，聊天区顶部固定栏。

#### empty

可选，无消息时的自定义空态内容。

#### message

可选，作用域插槽（`{ message }`），用于渲染 `type: 'custom'` 的业务卡片（如订单卡片、表单卡片）。

#### message-menu

可选，作用域插槽（`{ message }`），传入 `<menulist>` 时在无局部划选的右键点击自动弹出消息级右键菜单。

#### composer-hint

可选，输入胶囊上方居中提示语区域（覆盖 `hint` 参数）。

#### composer-top

可选，底部输入胶囊上方工具条区域（如引用回复条、快捷提示词）。

#### composer-left

可选，输入胶囊左侧 `+` 按钮旁的扩展按钮区。

#### composer-actions

可选，输入胶囊右侧发送按钮前的动作区（如思考开关、语音输入、模型切换；兼容旧插槽名 `composer-tools`）。

### 事件

#### send

`(event: clickgo.control.IChatSendEvent) => void`

用户点击发送或按 Enter 时触发，携带 `{ text, attachments }`。

#### cancel

`() => void`

点击终止按钮时触发。

#### load-more

`() => void`

点击顶部“加载更早消息”时触发。

#### retry

`(event: clickgo.control.IChatMessageEvent) => void`

点击发送失败消息的“重试”时触发。

#### system-action

`(event: clickgo.control.IChatSystemActionEvent) => void`

点击居中系统消息内的行内操作（如撤回后的“重新编辑”）时触发。

#### attachment-click

`(event: clickgo.control.IChatAttachmentEvent) => void`

点击消息内的图片或文件附件时触发。

#### attachment-remove

`(event: clickgo.control.IChatAttachmentEvent) => void`

移除输入区待发送附件时触发。

#### message-contextmenu

`(event: clickgo.control.IChatContextMenuEvent) => void`

右键点击消息时触发，携带 `{ message, event, clientX, clientY, selectedText }`。

#### link-click

`(event: clickgo.control.IChatLinkClickEvent) => void`

点击消息正文内的链接时触发；调用 `event.preventDefault()` 可阻止默认跳转以改由应用内处理（如伴随栏中切换左侧 Panel）。

#### paste-files

`(event: clickgo.control.IChatPasteFilesEvent) => void`

用户向输入区粘贴、全区域拖入或通过内置 `+` 文件选择器选取文件/图片时触发，携带 `{ files, source }`（`source` 为 `'paste'` | `'drop'` | `'select'`）。

#### attach-click

`(event: clickgo.control.ICustomEvent) => void`

点击底部 `+` 按钮时触发；调用 `event.preventDefault()` 可阻止拉起默认系统文件选择器，改由业务侧弹出自定义菜单。

#### interaction-submit

`(event: clickgo.control.IChatInteractionSubmitEvent) => void`

用户确认或提交底部内联交互卡片时触发，携带 `{ interaction, confirmed, values }`。

#### interaction-cancel

`(event: clickgo.control.IChatInteractionCancelEvent) => void`

用户取消或拒绝底部内联交互卡片时触发，携带 `{ interaction }`。

### 方法

#### toBottom

`(smooth?: boolean) => void`

滚动消息流至底部，默认平滑滚动。

#### closeMenu

`() => void`

关闭当前打开的消息右键菜单。

### 样式

采用纯 ClickGo 主题变量与独立控件包 `chat.cgc`（通过 `config.controls` 声明依赖 `marked`），自动适配 16 语种、明暗主题与 RTL 方向。底部采用一体化圆角胶囊输入栏（左侧 `+` 选文件、中间自适应多行无边框输入、右侧动作插槽与圆形发送/终止图标按钮），并内置全区域文件拖拽悬停遮罩。消息流内置 `eflow` 智能贴底滚动，工具详情中的超长 JSON 自动切换固定高度原生 `eflow` 滚动，无浏览器原生滚动条。

### 示例

```xml
<chat
    v-model="input"
    v-model:attachments="pendingFiles"
    :messages="messages"
    peer-variant="flat"
    :pending="generating"
    :show-cancel="generating"
    @send="onSend"
    @cancel="onCancel"
    @link-click="onLinkClick"
></chat>
```
