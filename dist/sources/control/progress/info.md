进度条组件，内置 WAI-ARIA `progressbar` 语义并自动对进度值做 `0–100` 边界钳位。

### 参数

#### modelValue

`number` | `string`

双向绑定，当前进度值（0-100，支持小数），默认 0。负数、空串或非数值自动按 `0` 渲染，大于 `100` 自动钳位为 `100`。

#### type

`'default'` | `'primary'` | `'info'` | `'warning'` | `'danger'` | `'cg'`

进度条类型，默认 `default`。

### 样式

使用 flex 布局，包含背景轨道（`overflow: hidden`）和进度填充条。进度条具有圆角样式。

支持多种类型（default/primary/info/warning/danger/cg）对应不同的进度条颜色。进度填充条宽度根据规范化后的 `modelValue` 动态变化，并同步 `aria-valuemin`、`aria-valuemax`、`aria-valuenow`。

进度变化时具有平滑的过渡动画效果。

### 示例

```xml
<progress :modelValue="50" type="primary"></progress>
<progress :modelValue="33.5" type="cg"></progress>
```
