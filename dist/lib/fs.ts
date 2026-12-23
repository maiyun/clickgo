/**
 * /clickgo/ ClickGo 系统文件目录，永远只读
 * /storage/ 本地模式可用，用于读取本地用户文件
 * /appdata/ 应用专属持久化目录，按应用标识隔离且免弹窗（Web 走 OPFS、Native 走本地沙盒、WebOS 可重写）
 * /mounted/ 挂载目录，可挂载第三方，如 /mounted/clouddrive/
 * /package/ 包内文件存在时可用，用于读取包内文件，永远只读
 * /current/ app 运行起来的 task 的当前路径链接，这是个软连接，实际映射到实际的运行目录
*/
import * as clickgo from '../clickgo';
import * as lTool from './tool';
import * as lTask from './task';
import * as lForm from './form';
import * as lCore from './core';
import * as lHost from './host';

/** --- 系统级 ID --- */
let sysId = '';

/**
 * --- 初始化系统级 ID，仅能设置一次 ---
 * @param id 系统级 ID
 */
export function initSysId(id: string): void {
    if (sysId) {
        return;
    }
    sysId = id;
}

const clickgoFiles = ['/app/', '/app/demo.cga', '/app/task.cga', '/control/', '/control/accordion.cgc', '/control/arteditor.cgc', '/control/box.cgc', '/control/breadcrumb.cgc', '/control/captcha.cgc', '/control/chat.cgc', '/control/common.cgc', '/control/cube.cgc', '/control/desc.cgc', '/control/desktop.cgc', '/control/drawer.cgc', '/control/echarts.cgc', '/control/fabric.cgc', '/control/form.cgc', '/control/iconview.cgc', '/control/jodit.cgc', '/control/konva.cgc', '/control/map.cgc', '/control/marked.cgc', '/control/mdeditor.cgc', '/control/monaco.cgc', '/control/mpegts.cgc', '/control/nav.cgc', '/control/novnc.cgc', '/control/objviewer.cgc', '/control/page.cgc', '/control/pdf.cgc', '/control/property.cgc', '/control/qrcode.cgc', '/control/swiper.cgc', '/control/table.cgc', '/control/task.cgc', '/control/waterfall.cgc', '/control/web.cgc', '/control/xterm.cgc', '/global.css', '/icon.png', '/index.js', '/notosans-regular.ttf', '/theme/', '/theme/admin-light.cgt', '/theme/classic-light.cgt', '/theme/cloud-dark.cgt', '/theme/cloud-light.cgt', '/theme/cyber-dark.cgt', '/theme/dark.cgt', '/theme/dashboard-light.cgt', '/theme/light.cgt', '/theme/modern-dark.cgt', '/theme/modern-light.cgt', '/theme/software-dark.cgt', '/theme/software-light.cgt'];

/** --- fs lib 用到的语言包 --- */
const localeData: Record<string, {
    // eslint-disable-next-line @typescript-eslint/naming-convention
    'apply-unmount': string;
}> = {
    'en': {
        'apply-unmount': 'Are you sure to unmount the "?" mount point?',
    },
    'sc': {
        'apply-unmount': '确定卸载“?”挂载点吗？'
    },
    'tc': {
        'apply-unmount': '確定卸載「?」掛載點嗎？'
    },
    'ja': {
        'apply-unmount': '「?」マウントポイントをアンマウントしてよろしいですか？'
    },
    'ko': {
        'apply-unmount': '"?" 마운트 지점을 언마운트하시겠습니까?'
    },
    'th': {
        'apply-unmount': 'คุณแน่ใจหรือว่าต้องการยกเลิกการติดตั้งจุดติดตั้ง "?"'
    },
    'es': {
        'apply-unmount': '¿Está seguro de que desea desmontar el punto de montaje "?"'
    },
    'de': {
        'apply-unmount': 'Möchten Sie den Einhängepunkt "?" wirklich demontieren?'
    },
    'fr': {
        'apply-unmount': 'Voulez-vous vraiment démonter le point de montage "?"'
    },
    'pt': {
        'apply-unmount': 'Tem certeza de que deseja desmontar o ponto de montagem "?"'
    },
    'ru': {
        'apply-unmount': 'Вы уверены, что хотите отмонтировать точку монтирования "?"'
    },
    'vi': {
        'apply-unmount': 'Bạn có chắc chắn muốn tháo dỡ điểm gắn "?" không?'
    },
    'ar': {
        'apply-unmount': 'هل أنت متأكد من إلغاء تحميل نقطة التحميل "?"؟'
    },
    'id': {
        'apply-unmount': 'Apakah Anda yakin ingin melepas titik pemasangan "?"?'
    },
    'it': {
        'apply-unmount': 'Sei sicuro di voler smontare il punto di montaggio "?"?'
    },
    'tr': {
        'apply-unmount': '"?" bağlama noktasının bağlantısını kaldırmak istediğinizden emin misiniz?'
    }
};

/** --- 已经挂载的列表 --- */
const mounts: Record<string, IMountHandler> = {};

/** --- 根据 mounted 的 path 获取挂载点 name --- */
function getMountName(path: string): string {
    const io = path.slice(9).indexOf('/');
    return io === -1 ? path.slice(9) : path.slice(9, io + 9);
}

/** --- 规范化虚拟文件系统路径，统一斜杠方向 --- */
function normalizeFsPath(path: string): string {
    return lTool.urlResolve('/', path.replace(/\\/g, '/'));
}

/**
 * --- 挂载到 mounted 目录下 ---
 * @param current 当前任务 id
 * @param name 目录名
 * @param handler 回调相关
 */
export function mount(current: lCore.TCurrent, name: string, handler: IMountHandler): boolean {
    if (typeof current !== 'string') {
        current = current.taskId;
    }
    if (mounts[name]) {
        return false;
    }
    if (!/^[a-zA-Z][\w]+$/.test(name)) {
        return false;
    }
    const isSysCaller = Boolean(sysId && current === sysId);
    if (!isSysCaller && lTask.getOrigin(current)) {
        const val = 'fs./mounted/' + name + '/w';
        const runtime = lTask.getRuntime(sysId, current);
        if (runtime) {
            if (!runtime.permissions.includes(val)) {
                runtime.permissions.push(val);
            }
        }
    }
    const stored: IMountHandler = isSysCaller
        ? handler
        : { ...handler, 'protected': false, 'publicRead': false };
    stored.date = new Date();
    mounts[name] = stored;
    return true;
}

/**
 * --- 卸载 mounted（受保护挂载点仅允许 sysId 卸载；系统级 sysId 调用时静默卸载，普通调用弹出确认） ---
 * @param name 目录名
 * @param current 可选调用方；传入 sysId 时免确认直接卸载（用于 WebOS 切换账号或登出时重置挂载）
 */
export async function unmount(name: string, current?: lCore.TCurrent): Promise<boolean> {
    const target = mounts[name];
    if (!target) {
        return true;
    }
    const callerId = typeof current === 'string' ? current : current?.taskId;
    const isSysCaller = Boolean(sysId && callerId === sysId);
    if (target.protected && !isSysCaller) {
        return false;
    }
    if (!isSysCaller) {
        const loc = localeData[lCore.config.locale]?.['apply-unmount'] ?? localeData['en']['apply-unmount'];
        if (!await lForm.superConfirm(sysId, loc.replace('?', '/mounted/' + lTool.escapeHTML(name) + '/'))) {
            return false;
        }
    }
    delete mounts[name];
    return true;
}

/**
 * --- 弹出跨宿主文件/目录选择框，统一返回完整 ClickGo 标准路径并自动授予当前任务单路径读写权限 ---
 * @param current 当前任务或窗体
 * @param options 标题、初始标准路径、扩展名过滤与多选/目录选项
 * @returns 选中的 ClickGo 标准路径列表（如 /storage/... 或 /mounted/...）；取消或不支持返回 null
 */
export async function openDialog(
    current: lCore.TCurrent,
    options: lHost.IOpenDialogOptions = {}
): Promise<string[] | null> {
    const ctx = lHost.resolveContext(current);
    const driver = lHost.getFileDialogDriver();
    if (!ctx || !driver.open) {
        return null;
    }
    const normalizedOptions = options.path
        ? { ...options, 'path': normalizeFsPath(options.path) }
        : options;
    const raw = await driver.open(ctx, normalizedOptions);
    if (!Array.isArray(raw) || raw.length === 0) {
        return null;
    }
    const paths = raw
        .filter((item): item is string => typeof item === 'string' && item.length > 0)
        .map(normalizeFsPath);
    if (paths.length === 0) {
        return null;
    }
    lHost.grantFilePermissions(ctx.taskId, paths, 'w');
    return paths;
}

/**
 * --- 弹出跨宿主文件保存框，统一返回完整 ClickGo 标准路径并自动授予当前任务单路径写入权限 ---
 * @param current 当前任务或窗体
 * @param options 标题、默认文件名、初始标准路径与扩展名过滤
 * @returns 选中的 ClickGo 标准路径（如 /storage/... 或 /mounted/...）；取消或不支持返回 null
 */
export async function saveDialog(
    current: lCore.TCurrent,
    options: lHost.ISaveDialogOptions = {}
): Promise<string | null> {
    const ctx = lHost.resolveContext(current);
    const driver = lHost.getFileDialogDriver();
    if (!ctx || !driver.save) {
        return null;
    }
    const normalizedOptions = options.path
        ? { ...options, 'path': normalizeFsPath(options.path) }
        : options;
    const raw = await driver.save(ctx, normalizedOptions);
    if (typeof raw !== 'string' || !raw) {
        return null;
    }
    const path = normalizeFsPath(raw);
    lHost.grantFilePermissions(ctx.taskId, [path], 'w');
    return path;
}

export async function getContent(current: lCore.TCurrent | null, path: string, options?: {
    'start'?: number;
    'end'?: number;
    'progress'?: (loaded: number, total: number) => void | Promise<void>;
    /** --- 网络模式下携带后缀，如 ?123 --- */
    'after'?: string;
}): Promise<string | Blob | null>;
export async function getContent(current: lCore.TCurrent | null, path: string, options: BufferEncoding | {
    'encoding': BufferEncoding;
    'start'?: number;
    'end'?: number;
    'progress'?: (loaded: number, total: number) => void | Promise<void>;
}): Promise<string | null>;
/**
 * --- 读取完整文件或一段 ---
 * @param current 当前任务 id（可传 null 将只读取完全公开数据，如 clickgo 文件夹）
 * @param path 文件路径
 * @param options 编码或选项
 */
export async function getContent(current: lCore.TCurrent | null, path: string, options?: BufferEncoding | {
    'encoding'?: BufferEncoding;
    'start'?: number;
    'end'?: number;
    'progress'?: (loaded: number, total: number) => void | Promise<void>;
    /** --- 如果是网络加载的，则会附带后缀，如 ?123 --- */
    'after'?: string;
}): Promise<Blob | string | null> {
    if (current && (typeof current !== 'string')) {
        current = current.taskId;
    }
    path = normalizeFsPath(path);
    const fpath = path.slice(8);
    if (typeof options === 'string') {
        options = {
            'encoding': options,
        };
    }
    else {
        options ??= {};
    }
    const encoding = options.encoding;
    const start = options.start;
    const end = options.end;
    if (path.startsWith('/clickgo/') || path.startsWith('http:') || path.startsWith('https:') || path.startsWith('file:')) {
        let ourl: string = '';
        if (path.startsWith('/clickgo/')) {
            if (!clickgoFiles.includes(fpath)) {
                return null;
            }
            ourl = clickgo.getDirname() + fpath;
        }
        else {
            ourl = path + (options.after ?? '');
        }
        try {
            let blob: Blob | null = null;
            const headers: Record<string, string> = {};
            if (start ?? end) {
                headers['range'] = `bytes=${start ?? '0'}-${end ?? ''}`;
            }
            if (options.progress) {
                blob = await lTool.request(ourl, {
                    'headers': headers,
                    'progress': options.progress,
                    'responseType': 'blob'
                });
            }
            else {
                blob = await (await fetch(ourl, {
                    'headers': headers
                })).blob();
            }
            if (!blob) {
                return null;
            }
            if (!encoding) {
                return blob;
            }
            return await new Promise(function(resolve) {
                const fr = new FileReader();
                fr.addEventListener('load', function() {
                    resolve(fr.result as string | null);
                });
                fr.readAsText(blob, encoding);
            });
        }
        catch {
            return null;
        }
    }
    else if (path.startsWith('/storage/') || path.startsWith('/mounted/')) {
        if (!current) {
            return null;
        }
        if (path.startsWith('/mounted/')) {
            const name = getMountName(path);
            const hanlder = mounts[name];
            if (!hanlder) {
                return null;
            }
            if (!hanlder.publicRead) {
                const r = await lTask.checkPermission(current, 'fs.' + path + 'r', false, undefined);
                if (!r[0]) {
                    return null;
                }
            }
            return hanlder.getContent?.(path.slice(9 + name.length), options) ?? null;
        }
        const r = await lTask.checkPermission(current, 'fs.' + path + 'r', false, undefined);
        if (!r[0]) {
            return null;
        }
        // --- storage（路由到当前宿主的 /storage/ 驱动） ---
        const driver = lHost.getStorageFsDriver();
        const ctx = lHost.resolveContext(current || sysId);
        if (!driver?.getContent || !ctx) {
            return null;
        }
        return driver.getContent(ctx, fpath, options);
    }
    else if (path.startsWith('/appdata/')) {
        if (!current) {
            return null;
        }
        const driver = lHost.getAppDataDriver();
        const ctx = lHost.resolveContext(current || sysId);
        if (!driver?.getContent || !ctx) {
            return null;
        }
        return driver.getContent(ctx, fpath, options);
    }
    else if (path.startsWith('/package/') || path.startsWith('/current/')) {
        if (!current) {
            return null;
        }
        const task = lTask.getOrigin(current);
        if (!task) {
            return null;
        }
        if (path.startsWith('/current/')) {
            return getContent(current, task.current + fpath, options);
        }
        const file = await task.app.package.getContent(fpath);
        if (!file) {
            return null;
        }
        if (typeof file === 'string') {
            // --- 是文本直接返回 ---
            return file;
        }
        if (!options.encoding) {
            // --- 没有编码则返回 blob ---
            if (start === undefined && end === undefined) {
                return file;
            }
            return file.slice(start, end, file.type);
        }
        const encoding = options.encoding;
        return new Promise(function(resolve) {
            const fr = new FileReader();
            fr.addEventListener('load', function() {
                resolve(fr.result as string | null);
            });
            fr.readAsText(file, encoding);
        });
    }
    else {
        return null;
    }
}

/**
 * --- 写入文件内容 ---
 * @param current 当前任务 id
 * @param path 文件路径
 * @param data 要写入的内容
 * @param options 选项
 */
export async function putContent(current: lCore.TCurrent, path: string, data: string | Blob, options: {
    'encoding'?: BufferEncoding | null;
    'mode'?: string | number;
    'flag'?: string | number;
} = {}): Promise<boolean> {
    if (typeof current !== 'string') {
        current = current.taskId;
    }
    path = normalizeFsPath(path);
    const fpath = path.slice(8);
    if (path.startsWith('/clickgo/')) {
        return false;
    }
    else if (path.startsWith('/storage/') || path.startsWith('/mounted/')) {
        const r = await lTask.checkPermission(current, 'fs.' + path + 'w', false, undefined);
        if (!r[0]) {
            return false;
        }
        if (path.startsWith('/mounted/')) {
            const name = getMountName(path);
            const hanlder = mounts[name];
            if (!hanlder) {
                return false;
            }
            return hanlder.putContent?.(path.slice(9 + name.length), data, options) ?? false;
        }
        // --- storage（路由到当前宿主的 /storage/ 驱动） ---
        const driver = lHost.getStorageFsDriver();
        const ctx = lHost.resolveContext(current || sysId);
        if (!driver?.putContent || !ctx) {
            return false;
        }
        return driver.putContent(ctx, fpath, data, options);
    }
    else if (path.startsWith('/appdata/')) {
        const driver = lHost.getAppDataDriver();
        const ctx = lHost.resolveContext(current || sysId);
        if (!driver?.putContent || !ctx) {
            return false;
        }
        return driver.putContent(ctx, fpath, data, options);
    }
    else if (path.startsWith('/package/')) {
        return false;
    }
    else if (path.startsWith('/current/')) {
        const task = lTask.getOrigin(current);
        if (!task) {
            return false;
        }
        return putContent(current, task.current + fpath, data, options);
    }
    else {
        return false;
    }
}

/**
 * --- 读取链接的 target ---
 * @param current 当前任务 id
 * @param path 要读取的路径
 * @param encoding 编码
 */
export async function readLink(
    current: lCore.TCurrent, path: string, encoding?: BufferEncoding
): Promise<string | null> {
    if (typeof current !== 'string') {
        current = current.taskId;
    }
    path = normalizeFsPath(path);
    if (path.startsWith('/clickgo/')) {
        return null;
    }
    else if (path.startsWith('/storage/') || path.startsWith('/mounted/')) {
        if (path.startsWith('/mounted/')) {
            const name = getMountName(path);
            const hanlder = mounts[name];
            if (!hanlder) {
                return null;
            }
            if (!hanlder.publicRead) {
                const r = await lTask.checkPermission(current, 'fs.' + path + 'r', false);
                if (!r[0]) {
                    return null;
                }
            }
            return hanlder.readLink?.(path.slice(9 + name.length), encoding) ?? null;
        }
        const r = await lTask.checkPermission(current, 'fs.' + path + 'r', false);
        if (!r[0]) {
            return null;
        }
        // --- storage ---
        const driver = lHost.getStorageFsDriver();
        const ctx = lHost.resolveContext(current || sysId);
        if (!driver?.readLink || !ctx) {
            return null;
        }
        return driver.readLink(ctx, path.slice(8), encoding);
    }
    else if (path.startsWith('/package/')) {
        return null;
    }
    else if (path.startsWith('/current/')) {
        const task = lTask.getOrigin(current);
        if (!task) {
            return null;
        }
        return task.current;
    }
    else {
        return null;
    }
}

/**
 * --- 把源文件创建一个 link ---
 * @param current 当前任务 id
 * @param filePath 源文件
 * @param linkPath 连接路径
 * @param type 选项
 */
export async function symlink(current: lCore.TCurrent, filePath: string, linkPath: string, type?: 'dir' | 'file' | 'junction'): Promise<boolean> {
    if (typeof current !== 'string') {
        current = current.taskId;
    }
    filePath = normalizeFsPath(filePath);
    linkPath = normalizeFsPath(linkPath);
    if (filePath.startsWith('/clickgo/')) {
        return false;
    }
    else if (filePath.startsWith('/storage/') || filePath.startsWith('/mounted/')) {
        const r = await lTask.checkPermission(current, 'fs.' + filePath + 'w', false);
        if (!r[0]) {
            return false;
        }
        if (filePath.startsWith('/mounted/')) {
            const fname = getMountName(filePath);
            const lname = getMountName(linkPath);
            if (fname !== lname) {
                return false;
            }
            const hanlder = mounts[fname];
            if (!hanlder) {
                return false;
            }
            return hanlder.symlink?.(filePath.slice(9 + fname.length), linkPath.slice(9 + fname.length), type) ?? false;
        }
        // --- storage ---
        const driver = lHost.getStorageFsDriver();
        const ctx = lHost.resolveContext(current || sysId);
        if (!driver?.symlink || !ctx || !linkPath.startsWith('/storage/')) {
            return false;
        }
        return driver.symlink(ctx, filePath.slice(8), linkPath.slice(8), type);
    }
    else if (filePath.startsWith('/package/')) {
        return false;
    }
    else if (filePath.startsWith('/current/')) {
        const task = lTask.getOrigin(current);
        if (!task) {
            return false;
        }
        if (linkPath.startsWith('/current/')) {
            linkPath = task.current + linkPath.slice(8);
        }
        return symlink(current, task.current + filePath.slice(8), linkPath, type);
    }
    else {
        return false;
    }
}

/**
 * --- 删除一个文件 ---
 * @param current 当前任务 id
 * @param path 要删除的文件路径
 */
export async function unlink(current: lCore.TCurrent, path: string): Promise<boolean> {
    if (typeof current !== 'string') {
        current = current.taskId;
    }
    path = normalizeFsPath(path);
    const fpath = path.slice(8);
    if (path.startsWith('/clickgo/')) {
        return false;
    }
    else if (path.startsWith('/storage/') || path.startsWith('/mounted/')) {
        const r = await lTask.checkPermission(current, 'fs.' + path + 'w', false);
        if (!r[0]) {
            return false;
        }
        if (path.startsWith('/mounted/')) {
            const name = getMountName(path);
            const hanlder = mounts[name];
            if (!hanlder) {
                return false;
            }
            return hanlder.unlink?.(path.slice(9 + name.length)) ?? false;
        }
        // --- storage ---
        const driver = lHost.getStorageFsDriver();
        const ctx = lHost.resolveContext(current || sysId);
        if (!driver?.unlink || !ctx) {
            return false;
        }
        return driver.unlink(ctx, fpath);
    }
    else if (path.startsWith('/appdata/')) {
        const driver = lHost.getAppDataDriver();
        const ctx = lHost.resolveContext(current || sysId);
        if (!driver?.unlink || !ctx) {
            return false;
        }
        return driver.unlink(ctx, fpath);
    }
    else if (path.startsWith('/package/')) {
        return false;
    }
    else if (path.startsWith('/current/')) {
        const task = lTask.getOrigin(current);
        if (!task) {
            return false;
        }
        return unlink(current, task.current + fpath);
    }
    else {
        return false;
    }
}

async function getClickGoStats(path: string): Promise<IStats | null> {
    if (path.endsWith('/')) {
        // --- 文件夹 ---
        const date = new Date();
        const ms = date.getTime();
        return {
            isFile: function() {
                return false;
            },
            isDirectory: function() {
                return true;
            },
            isSymbolicLink: function() {
                return false;
            },
            'size': 0,
            'blksize': 0,
            'atimeMs': ms,
            'mtimeMs': ms,
            'ctimeMs': ms,
            'birthtimeMs': ms,
            'atime': date,
            'mtime': date,
            'ctime': date,
            'birthtime': date
        };
    }
    else {
        // --- 文件 ---
        try {
            const res = await fetch(clickgo.getDirname() + path, {
                'headers': {
                    'range': `bytes=0-1`
                }
            });
            const hdate = res.headers.get('date');
            const hmdate = res.headers.get('last-modified');
            let hlength = res.headers.get('content-range');
            if (hlength) {
                const lio = hlength.lastIndexOf('/');
                hlength = hlength.slice(lio + 1);
            }
            let date = new Date();
            let mdate = date;
            if (hdate) {
                date = new Date(hdate);
            }
            if (hmdate) {
                mdate = new Date(hmdate);
            }
            const ms = date.getTime();
            const mms = mdate.getTime();
            return {
                isFile: function() {
                    return true;
                },
                isDirectory: function() {
                    return false;
                },
                isSymbolicLink: function() {
                    return false;
                },
                'size': hlength ? parseInt(hlength) : 0,
                'blksize': hlength ? parseInt(hlength) : 0,
                'atimeMs': ms,
                'mtimeMs': mms,
                'ctimeMs': mms,
                'birthtimeMs': ms,
                'atime': date,
                'mtime': mdate,
                'ctime': mdate,
                'birthtime': date
            };
        }
        catch {
            return null;
        }
    }
}

/**
 * --- 获取对象是否存在，存在则返回 stats 对象，否则返回 null ---
 * @param current 当前任务 id
 * @param path 对象路径
 */
export async function stats(current: lCore.TCurrent, path: string): Promise<IStats | null> {
    if (typeof current !== 'string') {
        current = current.taskId;
    }
    path = normalizeFsPath(path);
    if (path.endsWith('/')) {
        path = path.slice(0, -1);
    }
    if (path === '/appdata' && !lHost.can('fs.appdata')) {
        return null;
    }
    if (['', '/clickgo', '/storage', '/appdata', '/mounted', '/package'].includes(path)) {
        const date = new Date();
        const ms = date.getTime();
        return {
            isFile: function() {
                return false;
            },
            isDirectory: function() {
                return true;
            },
            isSymbolicLink: function() {
                return false;
            },
            'size': 0,
            'blksize': 0,
            'atimeMs': ms,
            'mtimeMs': ms,
            'ctimeMs': ms,
            'birthtimeMs': ms,
            'atime': date,
            'mtime': date,
            'ctime': date,
            'birthtime': date
        };
    }
    if (path === '/current') {
        const date = new Date();
        const ms = date.getTime();
        return {
            isFile: function() {
                return false;
            },
            isDirectory: function() {
                return false;
            },
            isSymbolicLink: function() {
                return true;
            },
            'size': 0,
            'blksize': 0,
            'atimeMs': ms,
            'mtimeMs': ms,
            'ctimeMs': ms,
            'birthtimeMs': ms,
            'atime': date,
            'mtime': date,
            'ctime': date,
            'birthtime': date
        };
    }
    let fpath = path.slice(8);
    if (path.startsWith('/clickgo/')) {
        if (!clickgoFiles.includes(fpath)) {
            if (!clickgoFiles.includes(fpath + '/')) {
                return null;
            }
            fpath += '/';
        }
        return getClickGoStats(fpath);
    }
    else if (path.startsWith('/storage/')) {
        const r = await lTask.checkPermission(current, 'fs.' + path + 'r', false);
        if (!r[0]) {
            return null;
        }
        const driver = lHost.getStorageFsDriver();
        const ctx = lHost.resolveContext(current || sysId);
        if (!driver?.stats || !ctx) {
            return null;
        }
        return driver.stats(ctx, fpath);
    }
    else if (path.startsWith('/appdata/')) {
        const driver = lHost.getAppDataDriver();
        const ctx = lHost.resolveContext(current || sysId);
        if (!driver?.stats || !ctx) {
            return null;
        }
        return driver.stats(ctx, fpath);
    }
    else if (path.startsWith('/mounted/')) {
        const name = getMountName(path);
        const hanlder = mounts[name];
        if (!hanlder) {
            return null;
        }
        if (path === '/mounted/' + name) {
            const ms = hanlder.date!.getTime();
            return {
                isFile: function() {
                    return false;
                },
                isDirectory: function() {
                    return true;
                },
                isSymbolicLink: function() {
                    return false;
                },
                'size': 0,
                'blksize': 0,
                'atimeMs': ms,
                'mtimeMs': ms,
                'ctimeMs': ms,
                'birthtimeMs': ms,
                'atime': hanlder.date!,
                'mtime': hanlder.date!,
                'ctime': hanlder.date!,
                'birthtime': hanlder.date!
            };
        }
        if (!hanlder.publicRead) {
            const r = await lTask.checkPermission(current, 'fs.' + path + 'r', false);
            if (!r[0]) {
                return null;
            }
        }
        return hanlder.stats?.(path.slice(9 + name.length)) ?? null;
    }
    else if (path.startsWith('/package/') || path.startsWith('/current/')) {
        const task = lTask.getOrigin(current);
        if (!task) {
            return null;
        }
        if (path.startsWith('/current/')) {
            return stats(current, task.current + fpath);
        }
        const packageStats = task.app.package.stats(fpath);
        if (!packageStats) {
            return null;
        }
        const date = new Date();
        const ms = date.getTime();
        return {
            isFile: function() {
                return packageStats.isFile;
            },
            isDirectory: function() {
                return packageStats.isDirectory;
            },
            isSymbolicLink: function() {
                return false;
            },
            'size': packageStats.size,
            'blksize': packageStats.size,
            'atimeMs': ms,
            'mtimeMs': ms,
            'ctimeMs': ms,
            'birthtimeMs': ms,
            'atime': date,
            'mtime': date,
            'ctime': date,
            'birthtime': date
        };
    }
    else {
        return null;
    }
}

/**
 * --- 判断是否是目录或目录是否存在，是的话返回 stats ---
 * @param current 当前任务 id
 * @param path 判断路径
 */
export async function isDir(current: lCore.TCurrent, path: string): Promise<IStats | false> {
    const pstats = await stats(current, path);
    if (!pstats?.isDirectory()) {
        return false;
    }
    return pstats;
}

/**
 * --- 判断是否是文件或文件是否存在，是的话返回 stats ---
 * @param current 当前任务 id
 * @param path 判断路径
 */
export async function isFile(current: lCore.TCurrent, path: string): Promise<IStats | false> {
    const pstats = await stats(current, path);
    if (!pstats?.isFile()) {
        return false;
    }
    return pstats;
}

/**
 * --- 深度创建目录，如果最末目录存在，则自动创建成功 ---
 * @param current 当前任务 id
 * @param path 要创建的路径，如 /a/b/c/
 * @param mode 权限
 */
export async function mkdir(current: lCore.TCurrent, path: string, mode: number = 0o755): Promise<boolean> {
    if (typeof current !== 'string') {
        current = current.taskId;
    }
    path = normalizeFsPath(path);
    if (await isDir(current, path)) {
        return true;
    }
    const fpath = path.slice(8);
    if (path.startsWith('/clickgo/')) {
        return false;
    }
    else if (path.startsWith('/storage/') || path.startsWith('/mounted/')) {
        const r = await lTask.checkPermission(current, 'fs.' + path + 'w', false);
        if (!r[0]) {
            return false;
        }
        if (path.startsWith('/mounted/')) {
            const name = getMountName(path);
            const hanlder = mounts[name];
            if (!hanlder) {
                return false;
            }
            return hanlder.mkdir?.(path.slice(9 + name.length), mode) ?? false;
        }
        // --- storage ---
        const driver = lHost.getStorageFsDriver();
        const ctx = lHost.resolveContext(current || sysId);
        if (!driver?.mkdir || !ctx) {
            return false;
        }
        return driver.mkdir(ctx, fpath, mode);
    }
    else if (path.startsWith('/appdata/')) {
        const driver = lHost.getAppDataDriver();
        const ctx = lHost.resolveContext(current || sysId);
        if (!driver?.mkdir || !ctx) {
            return false;
        }
        return driver.mkdir(ctx, fpath, mode);
    }
    else if (path.startsWith('/package/')) {
        return false;
    }
    else if (path.startsWith('/current/')) {
        const task = lTask.getOrigin(current);
        if (!task) {
            return false;
        }
        return mkdir(current, task.current + fpath, mode);
    }
    else {
        return false;
    }
}

/**
 * --- 删除空目录 ---
 * @param current 当前任务 id
 * @param path 要删除的目录
 */
export async function rmdir(current: lCore.TCurrent, path: string): Promise<boolean> {
    if (typeof current !== 'string') {
        current = current.taskId;
    }
    path = normalizeFsPath(path);
    const fpath = path.slice(8);
    if (path.startsWith('/clickgo/')) {
        return false;
    }
    else if (path.startsWith('/storage/') || path.startsWith('/mounted/')) {
        const r = await lTask.checkPermission(current, 'fs.' + path + 'w', false);
        if (!r[0]) {
            return false;
        }
        if (path.startsWith('/mounted/')) {
            const name = getMountName(path);
            const hanlder = mounts[name];
            if (!hanlder) {
                return false;
            }
            return hanlder.rmdir?.(path.slice(9 + name.length)) ?? false;
        }
        // --- storage ---
        const driver = lHost.getStorageFsDriver();
        const ctx = lHost.resolveContext(current || sysId);
        if (!driver?.rmdir || !ctx) {
            return false;
        }
        return driver.rmdir(ctx, fpath);
    }
    else if (path.startsWith('/appdata/')) {
        const driver = lHost.getAppDataDriver();
        const ctx = lHost.resolveContext(current || sysId);
        if (!driver?.rmdir || !ctx) {
            return false;
        }
        return driver.rmdir(ctx, fpath);
    }
    else if (path.startsWith('/package/')) {
        return false;
    }
    else if (path.startsWith('/current/')) {
        const task = lTask.getOrigin(current);
        if (!task) {
            return false;
        }
        return rmdir(current, task.current + fpath);
    }
    else {
        return false;
    }
}

/**
 * --- 删除一个非空目录 ---
 * --- [ Danger ] [ 危险 ] ---
 * @param current 当前任务 id
 * @param path 目录路径
 */
export async function rmdirDeep(current: lCore.TCurrent, path: string): Promise<boolean> {
    if (typeof current !== 'string') {
        current = current.taskId;
    }
    path = normalizeFsPath(path);
    if (!path.endsWith('/')) {
        path += '/';
    }
    const list = await readDir(current, path);
    for (const item of list) {
        const stat = await stats(current, path + item.name);
        if (!stat) {
            return false;
        }
        if (stat.isDirectory()) {
            // --- 目录 ---
            const rtn = await rmdirDeep(current, path + item.name);
            if (!rtn) {
                return false;
            }
        }
        else {
            const rtn = await unlink(current, path + item.name);
            if (!rtn) {
                return false;
            }
        }
    }
    return rmdir(current, path);
}

/**
 * --- 修改权限 ---
 * @param current 当前任务 id
 * @param path 要修改的路径
 * @param mod 权限
 */
export async function chmod(current: lCore.TCurrent, path: string, mod: string | number): Promise<boolean> {
    if (typeof current !== 'string') {
        current = current.taskId;
    }
    path = normalizeFsPath(path);
    const fpath = path.slice(8);
    if (path.startsWith('/clickgo/')) {
        return false;
    }
    else if (path.startsWith('/storage/') || path.startsWith('/mounted/')) {
        const r = await lTask.checkPermission(current, 'fs.' + path + 'w', false);
        if (!r[0]) {
            return false;
        }
        if (path.startsWith('/mounted/')) {
            const name = getMountName(path);
            const hanlder = mounts[name];
            if (!hanlder) {
                return false;
            }
            return hanlder.chmod?.(path.slice(9 + name.length), mod) ?? false;
        }
        // --- storage ---
        const driver = lHost.getStorageFsDriver();
        const ctx = lHost.resolveContext(current || sysId);
        if (!driver?.chmod || !ctx) {
            return false;
        }
        return driver.chmod(ctx, fpath, mod);
    }
    else if (path.startsWith('/package/')) {
        return false;
    }
    else if (path.startsWith('/current/')) {
        const task = lTask.getOrigin(current);
        if (!task) {
            return false;
        }
        return chmod(current, task.current + fpath, mod);
    }
    else {
        return false;
    }
}

/**
 * --- 重命名/移动 文件文件夹 ---
 * @param current 当前任务 id
 * @param oldPath 老名
 * @param newPath 新名
 */
export async function rename(current: lCore.TCurrent, oldPath: string, newPath: string): Promise<boolean> {
    if (typeof current !== 'string') {
        current = current.taskId;
    }
    oldPath = normalizeFsPath(oldPath);
    newPath = normalizeFsPath(newPath);
    if (!oldPath.startsWith(newPath.slice(0, 9))) {
        return false;
    }
    const ofpath = oldPath.slice(8);
    const nfpath = newPath.slice(8);
    if (oldPath.startsWith('/clickgo/')) {
        return false;
    }
    else if (oldPath.startsWith('/storage/') || oldPath.startsWith('/mounted/')) {
        let r = await lTask.checkPermission(current, 'fs.' + oldPath + 'w', false);
        if (!r[0]) {
            return false;
        }
        r = await lTask.checkPermission(current, 'fs.' + newPath + 'w', false, undefined);
        if (!r[0]) {
            return false;
        }
        if (oldPath.startsWith('/mounted/')) {
            const fname = getMountName(oldPath);
            const lname = getMountName(newPath);
            if (fname !== lname) {
                return false;
            }
            const hanlder = mounts[fname];
            if (!hanlder) {
                return false;
            }
            return hanlder.rename?.(oldPath.slice(9 + fname.length), newPath.slice(9 + fname.length)) ?? false;
        }
        // --- storage ---
        const driver = lHost.getStorageFsDriver();
        const ctx = lHost.resolveContext(current || sysId);
        if (!driver?.rename || !ctx) {
            return false;
        }
        return driver.rename(ctx, ofpath, nfpath);
    }
    else if (oldPath.startsWith('/appdata/')) {
        const driver = lHost.getAppDataDriver();
        const ctx = lHost.resolveContext(current || sysId);
        if (!driver?.rename || !ctx) {
            return false;
        }
        return driver.rename(ctx, ofpath, nfpath);
    }
    else if (oldPath.startsWith('/package/')) {
        return false;
    }
    else if (oldPath.startsWith('/current/')) {
        const task = lTask.getOrigin(current);
        if (!task) {
            return false;
        }
        return rename(current, task.current + ofpath, task.current + nfpath);
    }
    else {
        return false;
    }
}

/**
 * --- 获取文件夹下文件列表 ---
 * @param current 当前任务 id
 * @param path 文件夹路径
 * @param encoding 编码
 */
export async function readDir(current: lCore.TCurrent, path: string, encoding?: BufferEncoding): Promise<IDirent[]> {
    if (typeof current !== 'string') {
        current = current.taskId;
    }
    path = normalizeFsPath(path);
    if (path === '/') {
        const list = [
            {
                isFile: function() {
                    return false;
                },
                isDirectory: function() {
                    return true;
                },
                isSymbolicLink: function() {
                    return false;
                },
                'name': 'clickgo'
            },
            {
                isFile: function() {
                    return false;
                },
                isDirectory: function() {
                    return true;
                },
                isSymbolicLink: function() {
                    return false;
                },
                'name': 'storage'
            },
            {
                isFile: function() {
                    return false;
                },
                isDirectory: function() {
                    return true;
                },
                isSymbolicLink: function() {
                    return false;
                },
                'name': 'appdata'
            },
            {
                isFile: function() {
                    return false;
                },
                isDirectory: function() {
                    return true;
                },
                isSymbolicLink: function() {
                    return false;
                },
                'name': 'mounted'
            },
            {
                isFile: function() {
                    return false;
                },
                isDirectory: function() {
                    return true;
                },
                isSymbolicLink: function() {
                    return false;
                },
                'name': 'package'
            },
            {
                isFile: function() {
                    return false;
                },
                isDirectory: function() {
                    return false;
                },
                isSymbolicLink: function() {
                    return true;
                },
                'name': 'current'
            },
        ];
        return list;
    }
    if (!path.endsWith('/')) {
        path += '/';
    }
    const fpath = path.slice(8);
    if (path.startsWith('/clickgo/')) {
        const list: IDirent[] = [];
        for (const item of clickgoFiles) {
            if (!item.startsWith(fpath)) {
                continue;
            }
            if (fpath === item) {
                // --- 是自己 ---
                continue;
            }
            const rpath = item.slice(fpath.length);
            if (rpath.includes('/')) {
                // --- 可能是下级 ---
                if (rpath.endsWith('/')) {
                    // --- 是个文件夹 ---
                    if (rpath.slice(0, -1).includes('/')) {
                        // --- 是好几层下面的文件夹了 ---
                        continue;
                    }
                    list.push({
                        isFile: function() {
                            return false;
                        },
                        isDirectory: function() {
                            return true;
                        },
                        isSymbolicLink: function() {
                            return false;
                        },
                        'name': rpath.slice(0, -1)
                    });
                }
                continue;
            }
            // --- 本层文件 ---
            list.push({
                isFile: function() {
                    return true;
                },
                isDirectory: function() {
                    return false;
                },
                isSymbolicLink: function() {
                    return false;
                },
                'name': rpath
            });
        }
        return list;
    }
    else if (path.startsWith('/storage/') || path.startsWith('/mounted/')) {
        const list: IDirent[] = [];
        if (path === '/mounted/') {
            for (const name in mounts) {
                list.push({
                    isFile: function() {
                        return false;
                    },
                    isDirectory: function() {
                        return true;
                    },
                    isSymbolicLink: function() {
                        return false;
                    },
                    'name': name
                });
            }
            return list;
        }
        if (path.startsWith('/mounted/')) {
            const name = getMountName(path);
            const hanlder = mounts[name];
            if (!hanlder) {
                return [];
            }
            if (!hanlder.publicRead) {
                const r = await lTask.checkPermission(current, 'fs.' + path + 'r', false);
                if (!r[0]) {
                    return [];
                }
            }
            return hanlder.readDir?.(path.slice(9 + name.length), encoding) ?? [];
        }
        const r = await lTask.checkPermission(current, 'fs.' + path + 'r', false);
        if (!r[0]) {
            return [];
        }
        // --- storage ---
        const driver = lHost.getStorageFsDriver();
        const ctx = lHost.resolveContext(current || sysId);
        if (!driver?.readDir || !ctx) {
            return [];
        }
        return driver.readDir(ctx, fpath, encoding);
    }
    else if (path.startsWith('/appdata/')) {
        const driver = lHost.getAppDataDriver();
        const ctx = lHost.resolveContext(current || sysId);
        if (!driver?.readDir || !ctx) {
            return [];
        }
        return driver.readDir(ctx, fpath, encoding);
    }
    else if (path.startsWith('/package/') || path.startsWith('/current/')) {
        const task = lTask.getOrigin(current);
        if (!task) {
            return [];
        }
        if (path.startsWith('/current/')) {
            return readDir(current, task.current + fpath, encoding);
        }
        return task.app.package.readDir(fpath).map((item) => ({
            isFile: function() {
                return item.isFile;
            },
            isDirectory: function() {
                return item.isDirectory;
            },
            isSymbolicLink: function() {
                return false;
            },
            'name': item.name
        }));
    }
    else {
        return [];
    }
}

/**
 * --- 复制文件夹里的内容到另一个地方，失败不会回滚 ---
 * @param current 当前任务 id
 * @param from 源，末尾加 /
 * @param to 目标，末尾加 /
 * @param ignore 忽略的文件
 */
export async function copyFolder(
    current: lCore.TCurrent, from: string, to: string, ignore: RegExp[] = []
): Promise<number> {
    if (typeof current !== 'string') {
        current = current.taskId;
    }
    let num = 0;
    // --- 如果源目录不存在或不是目录，则直接成功 :) ---
    if (!await isDir(current, from)) {
        return 0;
    }
    // --- 遍历源目录文件和文件夹，准备复制 ---
    const flist = await readDir(current, from);
    /** --- to 目录是否检查是否存在，空目录不复制，所以确定有 item file 的时候才创建 --- */
    let checkTo = false;
    for (const item of flist) {
        if (item.isDirectory()) {
            const r = await copyFolder(current, from + item.name + '/', to + item.name + '/', ignore);
            if (r === -1) {
                return r;
            }
            else {
                num += r;
            }
        }
        else if (item.isFile()) {
            // --- 先判断本文件是否被排除 ---
            if (ignore.length > 0 && lTool.match(item.name, ignore)) {
                continue;
            }
            if (!checkTo) {
                if (!await mkdir(current, to)) {
                    return -1;
                }
                checkTo = true;
            }
            if (!(await copyFile(current, from + item.name, to + item.name))) {
                continue;
            }
            ++num;
        }
    }
    return num;
}

/**
 * --- 复制文件 ---
 * @param current 当前任务 id
 * @param src 源文件
 * @param dest 目标文件
 */
export async function copyFile(current: lCore.TCurrent, src: string, dest: string): Promise<boolean> {
    if (typeof current !== 'string') {
        current = current.taskId;
    }
    src = normalizeFsPath(src);
    dest = normalizeFsPath(dest);
    if (src.startsWith('/current/') || dest.startsWith('/current/')) {
        const task = lTask.getOrigin(current);
        if (!task) {
            return false;
        }
        const resolvedSrc = src.startsWith('/current/') ? task.current + src.slice(8) : src;
        const resolvedDest = dest.startsWith('/current/') ? task.current + dest.slice(8) : dest;
        return copyFile(current, resolvedSrc, resolvedDest);
    }
    if (!dest.startsWith('/storage/') && !dest.startsWith('/mounted/') && !dest.startsWith('/appdata/')) {
        return false;
    }
    // --- 同源挂载/存储空间优先调用底层直接复制 ---
    if (src.startsWith('/storage/') && dest.startsWith('/storage/')) {
        let r = await lTask.checkPermission(current, 'fs.' + src + 'r', false);
        if (!r[0]) {
            return false;
        }
        r = await lTask.checkPermission(current, 'fs.' + dest + 'w', false);
        if (!r[0]) {
            return false;
        }
        const driver = lHost.getStorageFsDriver();
        const ctx = lHost.resolveContext(current || sysId);
        if (driver?.copyFile && ctx) {
            return driver.copyFile(ctx, src.slice(8), dest.slice(8));
        }
    }
    else if (src.startsWith('/appdata/') && dest.startsWith('/appdata/')) {
        const driver = lHost.getAppDataDriver();
        const ctx = lHost.resolveContext(current || sysId);
        if (driver?.copyFile && ctx) {
            return driver.copyFile(ctx, src.slice(8), dest.slice(8));
        }
    }
    else if (src.startsWith('/mounted/') && dest.startsWith('/mounted/')) {
        const fname = getMountName(src);
        const lname = getMountName(dest);
        if (fname === lname) {
            let r = await lTask.checkPermission(current, 'fs.' + src + 'r', false);
            if (!r[0]) {
                return false;
            }
            r = await lTask.checkPermission(current, 'fs.' + dest + 'w', false);
            if (!r[0]) {
                return false;
            }
            const handler = mounts[fname];
            if (handler?.copyFile) {
                return handler.copyFile(src.slice(9 + fname.length), dest.slice(9 + fname.length));
            }
        }
    }
    // --- 跨空间或驱动未提供 copyFile 时统一经 VFS 读写完成复制 ---
    const data = await getContent(current, src);
    if (data === null) {
        return false;
    }
    return putContent(current, dest, data);
}

// --- 类型 ---

export interface IMountHandler {
    /** --- 挂载时间，无需设置 --- */
    'date'?: Date;
    /** --- 受保护挂载点（仅 sysId 挂载时生效）：禁止非 sysId 卸载 --- */
    'protected'?: boolean;
    /** --- 公共只读授权（仅 sysId 挂载时生效）：读操作免权限弹窗，写操作仍受权限与实现约束 --- */
    'publicRead'?: boolean;
    getContent?: (path: string, options?: BufferEncoding | {
        'encoding'?: BufferEncoding;
        'start'?: number;
        'end'?: number;
        'progress'?: (loaded: number, total: number) => void | Promise<void>;
    }) => Blob | string | null | Promise<Blob | string | null>;
    putContent?: (path: string, data: string | Blob, options?: {
        'encoding'?: BufferEncoding | null;
        'mode'?: string | number;
        'flag'?: string | number;
    }) => boolean | Promise<boolean>;
    readLink?: (path: string, encoding?: BufferEncoding) => string | null | Promise<string | null>;
    symlink?: (filePath: string, linkPath: string, type?: 'dir' | 'file' | 'junction') => boolean | Promise<boolean>;
    unlink?: (path: string) => boolean | Promise<boolean>;
    stats?: (path: string) => IStats | null | Promise<IStats | null>;
    mkdir?: (path: string, mode?: number) => boolean | Promise<boolean>;
    rmdir?: (path: string) => boolean | Promise<boolean>;
    chmod?: (path: string, mod: string | number) => boolean | Promise<boolean>;
    rename?: (oldPath: string, newPath: string) => boolean | Promise<boolean>;
    readDir?: (path: string, encoding?: BufferEncoding) => IDirent[] | Promise<IDirent[]>;
    copyFile?: (src: string, dest: string) => boolean | Promise<boolean>;
}

/** --- 文件/文件夹信息对象 --- */
export interface IStats {
    isFile(): boolean;
    isDirectory(): boolean;
    isSymbolicLink(): boolean;
    'size': number;
    'blksize': number;
    'atimeMs': number;
    'mtimeMs': number;
    'ctimeMs': number;
    'birthtimeMs': number;
    'atime': Date;
    'mtime': Date;
    'ctime': Date;
    'birthtime': Date;
}

/** --- 目录下项目 ---  */
export interface IDirent {
    isFile(): boolean;
    isDirectory(): boolean;
    isSymbolicLink(): boolean;
    'name': string;
}
