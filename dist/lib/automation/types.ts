import type * as lCore from '../core';

/** --- 与 clickgo.command.TResult 同构的自动化执行结果 --- */
export type TAutomationResult<T> = { 'ok': true; 'data': T; } |
    { 'ok': false; 'error': { 'code': string; 'message': string; }; };

/** --- 支持的界面控件语义动作类型 --- */
export type TAction = 'click' | 'input' | 'select' | 'toggle' | 'read' | 'scroll';

/** --- 可选的滚动方向 --- */
export type TScrollDirection = 'up' | 'down' | 'left' | 'right';

/** --- 可视矩形区域（视口坐标） --- */
export interface IRect {
    'x': number;
    'y': number;
    'width': number;
    'height': number;
}

/** --- Select / Tab 等选项摘要 --- */
export interface IOptionSummary {
    'value': string;
    'label': string;
    'disabled'?: boolean;
}

/** --- 当前活动 Panel 作用域信息 --- */
export interface ISnapshotPanel {
    /** --- Panel 实例 ID --- */
    'panelId': string;
    /** --- Panel 文件或模块路径 --- */
    'path': string;
    /** --- 当前 Panel 路由查询参数 --- */
    'qs': Record<string, string>;
}

/** --- 动作执行或快照采集到的前端提示/弹窗反馈 --- */
export interface IAutomationNotice {
    /** --- 反馈来源：toast 提示或模态弹窗 --- */
    'kind': 'alert' | 'dialog';
    /** --- 可选提示语义类型（如 warning/danger/primary） --- */
    'type'?: string;
    /** --- 提示或报错正文 --- */
    'message': string;
}

/** --- 语义快照中的单个可见控件节点 --- */
export interface ISnapshotNode {
    /** --- 本轮快照分配的确定性引用（如 e1、e2） --- */
    'ref': string;
    /** --- ClickGo 控件名（如 button、text、select、switch、check、tab、label、table） --- */
    'control': string;
    /** --- 业务声明的语义名称（ai-name / data-cg-ai-name） --- */
    'name': string;
    /** --- 可选补充说明（ai-desc / data-cg-ai-desc） --- */
    'desc'?: string;
    /** --- 若位于活动 Panel 内，记录所属 Panel ID --- */
    'panelId'?: string;
    /** --- 若位于活动 Panel 内，记录所属 Panel 路径 --- */
    'panelPath'?: string;
    /** --- 控件当前值（password 自动脱敏为 "***"） --- */
    'value'?: string | string[];
    /** --- 勾选/开关控件的布尔状态 --- */
    'checked'?: boolean;
    /** --- 按钮、标签、已选项的可读文案 --- */
    'label'?: string;
    /** --- Select / Tab 等可用选项列表（最多截断至前 50 项） --- */
    'options'?: IOptionSummary[];
    /** --- 是否必填（取自 require/required 属性或相邻 .must 标签） --- */
    'required'?: boolean;
    /** --- 文本/编辑器最大字符数（若声明） --- */
    'maxlength'?: number;
    /** --- 下拉控件是否多选 --- */
    'multi'?: boolean;
    /** --- 下拉控件是否远程搜索（需输入关键词检索） --- */
    'remote'?: boolean;
    /** --- 是否禁用 --- */
    'disabled': boolean;
    /** --- 是否只读（含 ai-readonly 或控件自身 readonly） --- */
    'readonly': boolean;
    /** --- 是否标记为高危操作（触发时强制弹出不可绕过的人工确认框） --- */
    'danger': boolean;
    /** --- 可选的高危确认提示文案 --- */
    'dangerMessage'?: string;
    /** --- 控件在视口中的边界框 --- */
    'rect': IRect;
}

/** --- 窗体语义快照结果 --- */
export interface ISnapshotResult {
    /** --- 快照递增版本号，用于检测引用陈旧 --- */
    'version': number;
    /** --- 所属 App 任务 ID --- */
    'taskId': string;
    /** --- 目标窗体 ID --- */
    'formId': string;
    /** --- 窗体标题 --- */
    'title': string;
    /** --- 窗体当前 formHash --- */
    'hash': string;
    /** --- 当前是否存在模态遮罩/弹窗锁定 --- */
    'modal': boolean;
    /** --- 当前窗体中全部处于激活状态的 Panel 清单 --- */
    'panels': ISnapshotPanel[];
    /** --- 当前 App 已公开的业务命令名（不含框架保留 UI 命令），有直达命令时建议优先使用 --- */
    'commands': string[];
    /** --- 当前可见且已声明语义的控件节点列表 --- */
    'nodes': ISnapshotNode[];
    /** --- 最近几秒内弹出的提示或报错反馈（如前端校验 alert / 后端错误 dialog） --- */
    'notices'?: IAutomationNotice[];
}

/** --- 启动可视化自动化会话选项 --- */
export interface IStartOptions {
    /** --- 顶部状态条显示的场景说明 --- */
    'label'?: string;
    /** --- 无新动作后自动退出并隐藏指针的空闲毫秒数；0 表示不自动超时，默认 0（MCP 自动启动默认 15000） --- */
    'idleTimeout'?: number;
    /** --- 是否展示顶部状态条与 Esc 接管按钮，默认 true --- */
    'showStatus'?: boolean;
    /** --- 外部取消信号 --- */
    'signal'?: AbortSignal;
}

/** --- 执行单个语义动作的选项 --- */
export interface IActOptions {
    /** --- 动作类型；省略时按控件类型自动推断（button->click，text->input，select->select，switch/check->toggle，其余->read） --- */
    'action'?: TAction;
    /** --- 快照分配的引用（如 "e1"），与 name 二选一 --- */
    'ref'?: string;
    /** --- 控件语义名称（ai-name），与 ref 二选一 --- */
    'name'?: string;
    /** --- 输入文本、数值、下拉选值、多选值数组或开关目标布尔值 --- */
    'value'?: string | number | boolean | string[];
    /** --- 下拉选择或页签切换时按展示标签匹配 --- */
    'label'?: string;
    /** --- 下拉选择时是否先清空当前已选项 --- */
    'clear'?: boolean;
    /** --- 滚动方向（action='scroll' 时生效，默认 'down'） --- */
    'scrollDirection'?: TScrollDirection;
    /** --- 滚动像素距离（action='scroll' 时生效，默认 240） --- */
    'scrollDistance'?: number;
    /** --- 指针移动动画时长（毫秒），0 表示瞬间完成，默认 420 --- */
    'duration'?: number;
    /** --- 是否启用虚拟指针与高亮视觉反馈，默认 true --- */
    'showPointer'?: boolean;
    /** --- 高危操作的自定义确认说明（不能覆盖/取消控件本身的 ai-danger 拦截） --- */
    'reason'?: string;
    /** --- 取消信号 --- */
    'signal'?: AbortSignal;
}

/** --- 单次语义动作执行结果 --- */
export interface IActResult {
    'ref': string;
    'name': string;
    'control': string;
    'action': TAction;
    'value'?: string | string[];
    'checked'?: boolean;
    'label'?: string;
    /** --- 命中 ai-danger 且经用户亲自确认后为 true --- */
    'confirmed'?: boolean;
    /** --- 本步执行期间新产生的前端提示或后端报错弹窗文案 --- */
    'notices'?: IAutomationNotice[];
}

/** --- 批量顺序执行的单条指令（支持普通控件动作或 wait 等待目标出现） --- */
export interface IBatchStep extends Omit<IActOptions, 'action'> {
    /** --- 动作类型；传 'wait' 时等待指定 name 的控件在视图中出现 --- */
    'action'?: TAction | 'wait';
    /** --- action='wait' 时的等待超时毫秒数，默认 5000 --- */
    'timeout'?: number;
}

/** --- 批量顺序执行结果（遇错、取消或 Esc 接管即停，保留已完成步骤与中断位置） --- */
export interface IBatchResult {
    /** --- 指令总条数 --- */
    'total': number;
    /** --- 已成功完成的步数 --- */
    'completed': number;
    /** --- 是否全部执行完成 --- */
    'done': boolean;
    /** --- 已完成步骤的逐条执行结果 --- */
    'results': IActResult[];
    /** --- 提前停止时的步骤索引、错误码与说明（done=false 时存在） --- */
    'stoppedAt'?: {
        'index': number;
        'code': string;
        'message': string;
    };
}

/** --- 窗体截屏选项 --- */
export interface ICaptureOptions {
    /** --- 是否把当前可见虚拟指针与高亮框叠入截图，默认 false --- */
    'includePointer'?: boolean;
    /** --- 输出图片格式，默认 'png' --- */
    'format'?: 'png' | 'jpeg' | 'webp';
    /** --- 有损格式压缩质量（0.1-1），默认 0.92 --- */
    'quality'?: number;
    /** --- 渲染缩放倍率，默认不超过 2 --- */
    'scale'?: number;
}

/** --- 窗体截屏结果 --- */
export interface ICaptureResult {
    'blob': Blob;
    'dataUrl': string;
    'width': number;
    'height': number;
    'mimeType': string;
}

/** --- 等待目标控件出现的选项 --- */
export interface IWaitOptions {
    /** --- 超时毫秒数，默认 5000 --- */
    'timeout'?: number;
    /** --- 轮询间隔毫秒数，默认 120 --- */
    'interval'?: number;
    /** --- 外部取消信号 --- */
    'signal'?: AbortSignal;
}

/** --- 命中 ai-danger 控件时交由外部确认器（如 <chat> 底部内联确认卡片）的请求信息 --- */
export interface IDangerConfirmRequest {
    /** --- 所属 App 任务 ID --- */
    'taskId': string;
    /** --- 目标窗体 ID --- */
    'formId': string;
    /** --- 目标控件的语义快照节点（含 name、control、label、value、rect、dangerMessage 等） --- */
    'node': ISnapshotNode;
    /** --- 即将执行的语义动作 --- */
    'action': TAction;
    /** --- 按当前任务语种本地化后的动作展示名 --- */
    'actionLabel': string;
    /** --- 本地化后的确认标题 --- */
    'title': string;
    /** --- 最终高危提示文案（优先 ai-danger 属性值，缺省用框架本地化默认文案） --- */
    'message': string;
    /** --- 可选的本次动作附加说明（来自 options.reason） --- */
    'reason'?: string;
    /** --- 即将输入或切换的目标值（如有） --- */
    'value'?: string | number | boolean | string[];
    /** --- 本地化后的确认按钮文案 --- */
    'okText': string;
    /** --- 本地化后的取消按钮文案 --- */
    'cancelText': string;
    /** --- 取消信号（用户按 Esc 接管或会话结束时触发） --- */
    'signal'?: AbortSignal;
}

/** --- 高危控件确认处理器：返回 true 放行、false 拒绝；返回 null/undefined 时回退框架默认确认框 --- */
export type TDangerConfirmHandler = (
    req: IDangerConfirmRequest
) => boolean | null | undefined | Promise<boolean | null | undefined>;

/** --- 自动化操作目标：支持 Form、Panel、formId、taskId 或 Control --- */
export type TTarget = lCore.TCurrent;

/** --- 会话级 act 方法重载接口：单步返回 IActResult，数组返回 IBatchResult --- */
export interface ISessionAct {
    (options: IActOptions): Promise<TAutomationResult<IActResult>>;
    (steps: IBatchStep[], options?: { 'signal'?: AbortSignal; }): Promise<TAutomationResult<IBatchResult>>;
}

/** --- 自动化会话句柄，封装起止、快照、动作、截屏与等待 --- */
export interface ISession {
    'taskId': string;
    'formId': string;
    'signal': AbortSignal;
    'isActive': () => boolean;
    'snapshot': () => TAutomationResult<ISnapshotResult>;
    'act': ISessionAct;
    'capture': (options?: ICaptureOptions) => Promise<TAutomationResult<ICaptureResult>>;
    'waitFor': (name: string, options?: IWaitOptions) => Promise<TAutomationResult<ISnapshotNode>>;
    'stop': () => void;
}
