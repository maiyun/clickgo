分段验证码输入框组件，适用于短信验证码、OTP 一次性口令和 PIN 码输入。支持逐格自动跳转、退格回退、方向键导航、粘贴或自动填充均摊，以及右键剪切/复制/粘贴菜单（可通过默认插槽覆盖）。

### 参数

#### disabled

`boolean` | `string`

是否禁用，默认 false。

#### readonly

`boolean` | `string`

是否只读，默认 false。

#### plain

`boolean` | `string`

是否朴素模式，默认 false。

#### require

`boolean` | `string`

是否必填，默认 false。全部格子未填满时显示必填提示并在 `content` 校验时返回失败。

#### length

`number` | `string`

格子数量，至少为 1，默认 6。

#### type

`'number'` | `'alphanumeric'` | `'text'`

允许输入的字符类型，默认 `number`。`number` 仅接受数字并启用数字键盘；`alphanumeric` 接受字母和数字；`text` 接受任意非空白字符。

#### mask

`boolean` | `string`

是否以密码掩码形式隐藏输入内容，默认 false。

#### separator

`number` | `string`

分组分隔步长，每隔指定位数显示一个 `-` 分隔符，0 为不分隔，默认 0。

#### size

`'s'` | `'m'` | `'l'`

格子尺寸，默认 `m`。

#### autofocus

`boolean` | `string`

挂载后是否自动聚焦到首个空格，默认 false。

#### placeholder

`string`

占位字符，单字符时应用到所有格子，多字符时按位置对应各格，默认空字符串。

#### modelValue

`string`

双向绑定，当前输入的完整验证码字符串，默认空字符串。

### 事件

#### focus

`(event: FocusEvent) => void`

焦点进入控件时触发（在内部格子间切换焦点不会重复触发）。

#### blur

`(event: FocusEvent) => void`

焦点离开整个控件时触发。

#### changed

`(value: string) => void`

输入内容发生变化时触发。

#### complete

`(value: string) => void`

全部格子填满且内容发生变化时触发，参数为完整验证码字符串，可用于自动进入下一步。

### 方法

#### focus

`(index?: number) => void`

使指定下标的格子获取焦点；省略下标时聚焦首个空格，全部填满时聚焦最后一格。

#### clear

`() => void`

清空所有格子并同步更新 `modelValue`。

### 示例

```xml
<otp v-model="code" length="6" separator="3" @complete="onComplete"></otp>
```
