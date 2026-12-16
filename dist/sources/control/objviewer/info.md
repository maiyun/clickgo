节点关系空间。以稳定 ID 声明节点、分区与连接，自动排版、分区网格、圆角直角折线与尺寸测量全部在控件内部完成；平移、滚轮、双指缩放和视口适应复用 Panzoom。不是 3D 场景或流程编辑器。

### 自动排版与走线

控件根据容器宽度和拓扑规模自动选择排版，无需外部手动指定布局模式或节点坐标：

- **宽容器**：采用子树宽度对齐的分层布局，父节点居中于自身子树上方并拉开不同分支的簇间距；同父下挂载大量分区或叶子导致单行过宽时，自动折成多行网格并沿外侧走廊无穿框走线。
- **窄容器（`< 600px`）**：自动切换紧凑纵排（分区内部单列）与左侧直角关系线。
- **连线**：统一采用带柔和圆角的直角正交折线（自动避开中心节点说明框），支持静态、流动虚线与移动圆点动画。

### 参数

#### groups

`clickgo.control.IObjviewerGroup[]`，默认 `[]`。以纯数据声明分区容器，每项含必填 `id` 及可选 `label`、`description`、`status`（`default / online / warning / offline`）、`statusLabel`、`columns`（`1–8`，缺省按节点数自动选列）、`collapsed`、`disabled`。

节点通过 `<objviewer-item group="分区ID">` 归属分区；控件底层绘制分区底板、中层绘制 SVG 连线、顶层绘制节点卡片，三层独立不遮挡。折叠分区隐藏内部节点并将指向其内部节点的连接自动汇聚到分区外缘。分区 ID 与节点 ID 共享选择、悬停、右键、聚焦与连线引用空间。

#### edges

`clickgo.control.IObjviewerEdge[]`，默认 `[]`。每条连接含 `source`、`target`（节点 ID 或分区 ID），可选 `label`、`status`（`default / online / warning / offline`）。端点不存在时暂不绘制，恢复节点后自动出现。状态与是否启用动画均由应用提供，不从端点猜测。

每条连接可独立设置动画：

- `animation`：`none / dash / dots`，默认 `none`；分别为静止连接、流动虚线、静止底线上的多个移动圆点。颜色跟随连接状态，选中关联节点或分区时使用主题色。
- `direction`：`forward / reverse / both`，默认 `forward`；分别沿 source → target、target → source、同时双向流动。仅改变动画，不交换节点关系或改变布局。
- `duration`：周期秒数，默认 `3`，限制为 `0.25–60`；dots 为圆点走完整条路径的时间，dash 为虚线纹理的一个动画周期。
- `dotCount`：dots 模式每个方向的圆点数，默认 `3`，取整并限制为 `1–8`。圆点均匀错开，双向时两组错开半个间隔。

路径随节点、分区、容器与尺寸变化更新；减少动态效果时隐藏移动圆点并停止虚线动画，保留静止连接。

#### root

`string`，默认空。优先根节点或分区 ID；未提供时优先无入边实体，再选择连接较多的实体。

#### gap

`number | string`，默认 `48`，自动布局的最小间隔，单位 CSS 像素，限制为 `24–400`。紧凑模式的纵向间隔固定为 24px。

#### bg

`'none' | 'dot' | 'grid'`，默认 `none`。

#### modelValue

`string`，当前选中节点或分区 ID，默认空，可用 v-model。轻点画布空白处（非拖拽平移）或按 `Escape` 可取消选中；移除选中目标时也会清空绑定，不触发 select。

#### toolbarTrigger

`'selected' | 'hover' | 'none'`，默认 `selected`。控制 `toolbar` 具名插槽何时浮出：`selected` 在选中目标上方/下方显示；`hover` 在指针移入节点或分区时延迟显示，移入工具条保持打开并在移出后延迟关闭（点击选中同样可触发）；`none` 关闭悬浮工具条。

#### focusDim

`boolean | string`，默认 `true`。存在选中节点或分区时，自动弱化非直接关联的节点、分区与连线，突出归属和链路。

#### controls

`boolean | string`，默认 `true`。控制右下角浮于画布之上的内置缩放/完整显示控制条是否显示；设为 `false` 隐藏后仍可通过手势及公开方法 `zoom()`、`fit()` 控制视口。

#### disabled

`boolean | string`，默认 `false`，禁用视图手势、工具栏、悬浮工具条与选择交互。

#### label

`string`，空间无障碍名称，由应用提供本地化文案。

### 事件

#### select

`clickgo.control.IObjviewerSelectEvent`：`detail: {nodeId, label, kind}`（`kind` 为 `'node' | 'group'`）。点击、Enter 或空格激活不同的可操作节点或分区时触发；重复选择不触发。控件不执行业务跳转。

#### hover

`clickgo.control.IObjviewerHoverEvent`：`detail: {nodeId, label, kind}`。指针进入节点或分区时触发，离开目标时 `nodeId` 与 `kind` 为空串。

#### contextmenu

`clickgo.control.IObjviewerContextMenuEvent`：`detail: {nodeId, label, kind, clientX, clientY, event}`。右键节点或分区标题栏时触发，便于应用挂载自定义菜单。

### 方法

- `fit()`：恢复完整显示，之后随视口缩放继续适应。
- `zoom(factor)`：围绕视口中心按相对比例缩放，如 `1.2`。用户缩放/平移后调整窗口保持当前比例和中心；内容边界变化重新适应。
- `focusNode(id, zoom?)`：将指定节点或分区居中定位到视口中心（折叠分区内的节点自动回退定位所属分区）；未传 `zoom` 时按目标尺寸自动选择清晰可读的比例。返回是否定位成功。
- `clearSelection()`：清空当前选中节点或分区并收起悬浮工具条。

### 插槽与尺寸

- 默认插槽仅放直属 `objviewer-item`，可用 `v-for`/`v-if`。节点 ID 必须非空且唯一；无效项隐藏，重复 ID 只使用第一项。
- `toolbar`：视口级作用域插槽，提供 `{id, kind, label, status, group}`。挂载于缩放视口之外，按钮始终保持 1:1 尺寸且自动跟随画布平移、缩放和边界避让。
- `empty`：无节点且无分区时自定义空态。

给容器明确高度或 flex 剩余空间；场景按真实节点尺寸、分区网格及 48px 留白计算，不用屏幕坐标反推，也无需 addLine、动画回调或延时 refresh。首次完整显示，大图可通过工具栏/手势放大或 `focusNode()` 定位查看。0 大小或隐藏视口恢复后自动适应；减少动态效果时连接与浮层静止。

### 示例

```xml
<objviewer
    :groups="[{id: 'region:ap', label: 'Asia Pacific', description: '2 nodes', status: 'online'}]"
    :edges="[{source: 'gateway', target: 'region:ap', status: 'online', animation: 'dots'}]"
    root="gateway"
    v-model="selected"
    style="height:420px;"
>
    <objviewer-item node-id="gateway" variant="hub" label="Gateway" status="online" icon="cpu"></objviewer-item>
    <objviewer-item node-id="api-1" group="region:ap" label="API Node 1" description="10.0.1.12" status="online"></objviewer-item>
    <objviewer-item node-id="db-1" group="region:ap" label="Primary DB" description="10.0.1.24" status="warning"></objviewer-item>
    <template v-slot:toolbar="{id, kind}">
        <button plain @click="refs.viewer.focusNode(id)">Focus {{kind}}</button>
    </template>
</objviewer>
```
