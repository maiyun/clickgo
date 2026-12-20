import { normalizeMarkerAnchor, type IMarker, type IMarkerContent, type TMarkerAnchor } from './marker';

// ========================
// --- 公开类型 ---
// ========================

/** --- 地理坐标 --- */
export interface IPoint {
    'lat': number;
    'lng': number;
}

/** --- 地图图形：path 的顺序表示节点顺序；edit 允许移动、插入和删除节点 --- */
export interface IShape {
    'path': IPoint[];
    'strokeColor'?: string;
    'strokeOpacity'?: number;
    'strokeWeight'?: number;
    'fillColor'?: string;
    'fillOpacity'?: number;
    'drag'?: boolean;
    'edit'?: boolean;
}

/**
 * --- MapLibre 适配层接收的数据和事件 ---
 * lib 是 iframe 中按版本加载的 MapLibre 原生库，动态脚本无本地类型声明；
 * emit 转发地图交互，pathChange 和 markerChange 在用户修改后同步数据。
 * nodeMenu 请求显示节点删除菜单，销毁由调用方负责。
 */
export interface IMapLibreOptions {
    'lib': any;
    'container': HTMLElement;
    'key': string;
    'center': IPoint;
    'zoom': number;
    'zoomControl': boolean;
    'createMarkerContent': (title?: string) => IMarkerContent;
    'defaultStrokeColor': string;
    'urlCn'?: string;
    /** --- OpenFreeMap 兼容镜像的主机名及可选端口；空值使用 tiles.openfreemap.org --- */
    'hostIntl'?: string;
    'inChina': (point: IPoint) => boolean;
    'emit': (event: string, ...args: any[]) => void;
    'pathChange': (
        type: 'line' | 'polygon', key: string, path: IPoint[],
        action: 'update' | 'insert' | 'remove', index?: number, old?: IPoint
    ) => void;
    'markerChange': (key: string, point: IPoint) => void;
    'nodeMenu': (type: 'line' | 'polygon', key: string, index: number, event: MouseEvent) => void;
}

// ========================
// --- 内部类型与状态 ---
// ========================

/** --- 矢量图形类型 --- */
type TKind = 'line' | 'polygon';

/** --- 自定义覆盖物条目 --- */
interface IOverlayEntry {
    'marker': any;
    'element': HTMLElement;
    'lat': number;
    'lng': number;
    'html': string;
}

/** --- 带标题、图标与尺寸切换能力的标记条目 --- */
interface IMarkerEntry {
    'marker': any;
    'element': HTMLElement;
    'label': HTMLDivElement;
    'anchor': TMarkerAnchor;
    'lat': number;
    'lng': number;
    'title'?: string;
    'icon'?: string;
    'width'?: number;
    'height'?: number;
    'drag': boolean;
    setIcon(icon?: string): void;
    setSize(width?: number, height?: number): void;
    setAnchor(anchor?: TMarkerAnchor): void;
}

/** --- 已挂载到 MapLibre 的折线/多边形状态 --- */
interface IShapeEntry {
    'id': string;
    'shape': IShape;
    'handles': any[];
    'listeners': Array<[string, string, (...args: any[]) => void]>;
}

/** --- 浅拷贝坐标路径数组 --- */
function clonePath(path: IPoint[]): IPoint[] {
    const result = new Array<IPoint>(path.length);
    for (let i = 0; i < path.length; ++i) {
        result[i] = { 'lat': path[i].lat, 'lng': path[i].lng };
    }
    return result;
}

/** --- 拷贝图形配置及其路径 --- */
function cloneShape(shape: IShape): IShape {
    return {
        'path': clonePath(shape.path),
        'strokeColor': shape.strokeColor,
        'strokeOpacity': shape.strokeOpacity,
        'strokeWeight': shape.strokeWeight,
        'fillColor': shape.fillColor,
        'fillOpacity': shape.fillOpacity,
        'drag': shape.drag,
        'edit': shape.edit,
    };
}

/** --- 按坐标逐点比对两条路径是否一致 --- */
function samePath(a: IPoint[], b: IPoint[]): boolean {
    if (a.length !== b.length) {
        return false;
    }
    for (let i = 0; i < a.length; ++i) {
        if (a[i].lat !== b[i].lat || a[i].lng !== b[i].lng) {
            return false;
        }
    }
    return true;
}

/** --- 按字段比对两个图形对象是否一致 --- */
function sameShape(a: IShape, b: IShape): boolean {
    return a.strokeColor === b.strokeColor
        && a.strokeOpacity === b.strokeOpacity
        && a.strokeWeight === b.strokeWeight
        && a.fillColor === b.fillColor
        && a.fillOpacity === b.fillOpacity
        && !!a.drag === !!b.drag
        && !!a.edit === !!b.edit
        && samePath(a.path, b.path);
}

/** --- 整图拖动过程中的临时状态 --- */
interface IDragState {
    'kind': TKind;
    'key': string;
    'start': IPoint;
    'path': IPoint[];
    'moved': boolean;
    'panEnabled': boolean;
}

/** --- 透明 1x1 PNG，用于非中国区或自定义底图下屏蔽多余栅格瓦片 --- */
const transparentPngBase64 = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR4nGNgYGBgAAAABQABpfZFQAAAAABJRU5ErkJggg==';

/** --- 国内天地图版权声明 --- */
const cnAttributionHtml = '&copy; <a href="https://www.tianditu.gov.cn" target="_blank" rel="noopener">天地图</a>' +
    ' - GS (2026) 4921号 - 甲测资字11110974';

/** --- 海外 OpenMapTiles / OSM 版权声明 --- */
const intlAttributionHtml = '<span style="white-space:nowrap">&copy; ' +
    '<a href="https://openmaptiles.org/" target="_blank" rel="noopener">OpenMapTiles</a> &copy; ' +
    '<a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a> contributors</span>';

/** --- 自定义瓦片协议的自增序号 --- */
let nextProtocol = 0;

// ========================
// --- 公开 API ---
// ========================

/** --- MapLibre 地图实例适配层，统一处理国内外瓦片切换、标记、覆盖物与图形编辑 --- */
export class MapLibreAdapter {

    /** --- 原生 MapLibre 地图实例 --- */
    public map: any;

    private readonly _options: IMapLibreOptions;

    private readonly _markers = new Map<string, IMarkerEntry>();

    private readonly _overlays = new Map<string, IOverlayEntry>();

    private readonly _shapes = new Map<string, IShapeEntry>();

    private _control: any;

    private _vectorTiles: string[] = [];

    private _vectorLoading = false;

    private _vectorLoaded = false;

    private _vectorLayers: string[] = [];

    private _vectorVisible = false;

    private _vectorLevel = -1;

    private _attribution: any;

    private _attributionHTML = '';

    private _vectorFailed = false;

    private readonly _vectorAbort = new AbortController();

    private _sequence = 0;

    private _drag?: IDragState;

    private readonly _cancelDrag = (): void => {
        this._endDrag();
    };

    private readonly _protocol = `clickgo-tile-${++nextProtocol}`;

    private readonly _pending: Partial<Record<TKind, Record<string, IShape>>> = {};

    private readonly _waiting = new Set<TKind>();

    private _disposed = false;

    /**
     * --- 初始化 MapLibre 实例、注册自定义瓦片协议并绑定交互事件 ---
     * @param options 适配层配置与回调
     */
    public constructor(options: IMapLibreOptions) {
        this._options = options;
        const lib = options.lib;
        const responseData = (data: ArrayBuffer): { 'data': ArrayBuffer; } => {
            const realm = options.container.ownerDocument.defaultView!;
            const result = new realm.Object() as { 'data': ArrayBuffer; };
            result.data = data;
            return result;
        };
        lib.addProtocol(this._protocol, async (params: any, abort: AbortController) => {
            const parts = params.url.match(/^[^:]+:\/\/(base|labels|vector)\/(\d+)\/(\d+)\/(\d+)(?:\/(\d+))?/);
            if (!parts) {
                return Promise.reject(new Error('Invalid tile URL'));
            }
            const [, layer, zs, xs, ys] = parts;
            const z = Number(zs);
            const x = Number(xs);
            const y = Number(ys);
            if (layer === 'vector') {
                const level = Number(parts[5]);
                if (!Number.isInteger(level) || level < 11 || this._vectorTileIsChina(z, x, y, level)) {
                    return responseData(new ArrayBuffer(0));
                }
                const template = this._vectorTiles[(x + y) % this._vectorTiles.length];
                const url = template.replace(/\{x\}/g, xs).replace(/\{y\}/g, ys).replace(/\{z\}/g, zs);
                const response = await fetch(url, { 'signal': abort.signal });
                if (!response.ok) {
                    return Promise.reject(new Error(`Tile request failed: ${response.status}`));
                }
                return responseData(await response.arrayBuffer());
            }
            const cn = this._rasterTileIsChina(z, x, y);
            if (!cn || (layer === 'labels' && options.urlCn)) {
                return responseData(Uint8Array.from(atob(transparentPngBase64), (c) => c.charCodeAt(0)).buffer);
            }
            const subdomain = String((x + y) % 8);
            const token = encodeURIComponent(options.key);
            const template = layer === 'labels'
                ? `https://t{s}.tianditu.gov.cn/cva_w/wmts?SERVICE=WMTS&REQUEST=GetTile&VERSION=1.0.0&LAYER=cva&STYLE=default&TILEMATRIXSET=w&FORMAT=tiles&TILEMATRIX={z}&TILEROW={y}&TILECOL={x}&tk=${token}`
                : options.urlCn ??
                    `https://t{s}.tianditu.gov.cn/vec_w/wmts?SERVICE=WMTS&REQUEST=GetTile&VERSION=1.0.0&LAYER=vec&STYLE=default&TILEMATRIXSET=w&FORMAT=tiles&TILEMATRIX={z}&TILEROW={y}&TILECOL={x}&tk=${token}`;
            const url = template
                .replace(/\{x\}/g, xs)
                .replace(/\{y\}/g, ys)
                .replace(/\{z\}/g, zs)
                .replace(/\{s\}/g, subdomain);
            const response = await fetch(url, { 'signal': abort.signal });
            if (!response.ok) {
                return Promise.reject(new Error(`Tile request failed: ${response.status}`));
            }
            return responseData(await response.arrayBuffer());
        });
        this.map = new lib.Map({
            'container': options.container,
            'center': [options.center.lng, options.center.lat],
            'zoom': options.zoom - 1,
            'minZoom': -1,
            'maxZoom': 17,
            'dragRotate': false,
            'pitchWithRotate': false,
            'attributionControl': false,
            'style': this._inMapRealm({
                'version': 8,
                'sources': {
                    'base': {
                        'type': 'raster',
                        'tiles': [`${this._protocol}://base/{z}/{x}/{y}`],
                        'tileSize': 256,
                    },
                    'labels': {
                        'type': 'raster',
                        'tiles': [`${this._protocol}://labels/{z}/{x}/{y}`],
                        'tileSize': 256,
                    },
                },
                'layers': [
                    { 'id': 'base', 'type': 'raster', 'source': 'base' },
                    { 'id': 'labels', 'type': 'raster', 'source': 'labels' },
                ],
            }),
        });
        this.map.on('error', (event: any) => {
            if (!this._disposed) {
                options.emit('error', event.error ?? event);
            }
        });
        this.map.on('load', () => {
            this._updateProvider();
        });
        this.setZoomControl(options.zoomControl);
        this.map.on('click', (e: any) => {
            const layers = [...this._shapes.values()].flatMap(
                (v) => [v.id, `${v.id}-fill`].filter((id) => this.map.getLayer(id))
            );
            if (this.map.queryRenderedFeatures(e.point, { 'layers': layers }).length) {
                return;
            }
            options.emit('mapClick', { 'lat': e.lngLat.lat, 'lng': e.lngLat.lng });
        });
        this.map.on('move', () => {
            this._updateProvider();
            const center = this.map.getCenter();
            options.emit('center', { 'lat': center.lat, 'lng': center.lng });
        });
        this.map.on('moveend', () => {
            this._updateProvider(true);
        });
        this.map.on('zoom', () => {
            this._updateProvider();
            options.emit('zoom', this.map.getZoom() + 1);
        });
        this.map.on('zoomend', () => {
            this._updateProvider(true);
        });
        this.map.on('resize', () => {
            this._updateProvider(true);
        });
        this.map.on('mousemove', (e: any) => {
            this._moveShape(e);
        });
        this.map.on('mouseup', () => {
            this._endDrag();
        });
        this.map.on('touchmove', (e: any) => {
            this._moveShape(e);
        });
        this.map.on('touchend', () => {
            this._endDrag();
        });
        const win = options.container.ownerDocument.defaultView;
        win?.addEventListener('blur', this._cancelDrag);
        win?.addEventListener('mouseup', this._cancelDrag);
        win?.addEventListener('touchend', this._cancelDrag);
        win?.addEventListener('touchcancel', this._cancelDrag);
    }

    /**
     * --- 切换右下角缩放控件显隐 ---
     * @param show 是否显示缩放控件
     * @returns 无返回值
     */
    public setZoomControl(show: boolean): void {
        if (show && !this._control) {
            this._control = new this._options.lib.NavigationControl({ 'showCompass': false });
            this.map.addControl(this._control, 'bottom-right');
        }
        else if (!show && this._control) {
            this.map.removeControl(this._control);
            this._control = undefined;
        }
    }

    /**
     * --- 按最新标记集合增量同步地图标记 ---
     * @param items 以键索引的标记数据
     * @returns 无返回值
     */
    public syncMarkers(items: Record<string, IMarker>): void {
        for (const [key, entry] of this._markers) {
            if (!(key in items)) {
                entry.marker.remove();
                this._markers.delete(key);
                this._options.emit('markerLeave', key);
            }
        }
        for (const key of Object.keys(items)) {
            const item = items[key];
            const anchor = normalizeMarkerAnchor(item.anchor);
            let entry = this._markers.get(key);
            // --- MapLibre Marker 的 anchor 仅在构造时生效，变化时重建 ---
            if (entry && entry.anchor !== anchor) {
                entry.marker.remove();
                this._markers.delete(key);
                this._options.emit('markerLeave', key);
                entry = undefined;
            }
            if (!entry) {
                const { element, label, setIcon, setSize, setAnchor } = this._options.createMarkerContent(item.title);
                setSize(item.width, item.height);
                setAnchor(anchor);
                setIcon(item.icon);
                const drag = !!item.drag;
                const marker = new this._options.lib.Marker({
                    'element': element,
                    'anchor': anchor,
                    'draggable': drag,
                }).setLngLat([item.lng, item.lat]).addTo(this.map);
                entry = {
                    'marker': marker,
                    'element': element,
                    'label': label,
                    'anchor': anchor,
                    'lat': item.lat,
                    'lng': item.lng,
                    'title': item.title,
                    'icon': item.icon,
                    'width': item.width,
                    'height': item.height,
                    'drag': drag,
                    'setIcon': setIcon,
                    'setSize': setSize,
                    'setAnchor': setAnchor,
                };
                this._markers.set(key, entry);
                element.addEventListener('click', (e) => {
                    e.stopPropagation();
                    this._options.emit('markerClick', key);
                });
                element.addEventListener('pointerenter', () => {
                    this._options.emit('markerEnter', key, element);
                });
                element.addEventListener('pointerleave', () => {
                    this._options.emit('markerLeave', key);
                });
                marker.on('drag', () => {
                    const p = marker.getLngLat();
                    const current = this._markers.get(key);
                    if (!current) {
                        return;
                    }
                    const lat = Math.round(p.lat * 1e6) / 1e6;
                    const lng = Math.round(p.lng * 1e6) / 1e6;
                    current.lat = lat;
                    current.lng = lng;
                    this._options.markerChange(key, { 'lat': lat, 'lng': lng });
                    this._options.emit('markerDrag', key);
                });
                marker.on('dragend', () => {
                    this._options.emit('markerDragend', key);
                });
                continue;
            }
            const moved = entry.lat !== item.lat || entry.lng !== item.lng;
            if (moved) {
                entry.lat = item.lat;
                entry.lng = item.lng;
                entry.marker.setLngLat([item.lng, item.lat]);
            }
            const drag = !!item.drag;
            if (entry.drag !== drag) {
                entry.drag = drag;
                entry.marker.setDraggable(drag);
            }
            if (entry.title !== item.title) {
                entry.title = item.title;
                entry.label.textContent = item.title ?? '';
            }
            if (entry.width !== item.width || entry.height !== item.height) {
                entry.width = item.width;
                entry.height = item.height;
                entry.setSize(item.width, item.height);
            }
            if (entry.icon !== item.icon) {
                entry.icon = item.icon;
                entry.setIcon(item.icon);
            }
            if (moved) {
                this._options.markerChange(key, { 'lat': item.lat, 'lng': item.lng });
            }
        }
    }

    /**
     * --- 按最新覆盖物集合增量同步自定义 HTML 覆盖物 ---
     * @param items 以键索引的覆盖物数据
     * @returns 无返回值
     */
    public syncOverlays(items: Record<string, { 'lat': number; 'lng': number; 'html': string; }>): void {
        for (const [key, entry] of this._overlays) {
            if (!(key in items)) {
                entry.marker.remove();
                this._overlays.delete(key);
            }
        }
        for (const key of Object.keys(items)) {
            const item = items[key];
            let entry = this._overlays.get(key);
            if (!entry) {
                const element = this._options.container.ownerDocument.createElement('div');
                element.className = 'cg-map-overlay';
                element.innerHTML = item.html;
                element.addEventListener('click', (e) => {
                    e.stopPropagation();
                    this._options.emit('overlayClick', key);
                });
                const marker = new this._options.lib.Marker({
                    'element': element,
                    'anchor': 'center',
                }).setLngLat([item.lng, item.lat]).addTo(this.map);
                entry = {
                    'marker': marker,
                    'element': element,
                    'lat': item.lat,
                    'lng': item.lng,
                    'html': item.html,
                };
                this._overlays.set(key, entry);
                continue;
            }
            if (entry.lat !== item.lat || entry.lng !== item.lng) {
                entry.lat = item.lat;
                entry.lng = item.lng;
                entry.marker.setLngLat([item.lng, item.lat]);
            }
            if (entry.html !== item.html) {
                entry.html = item.html;
                entry.element.innerHTML = item.html;
            }
        }
    }

    /**
     * --- 按图形类型增量同步折线或多边形图层与编辑手柄 ---
     * @param kind 图形类型
     * @param items 以键索引的图形数据
     * @returns 无返回值
     */
    public syncShapes(kind: TKind, items: Record<string, IShape>): void {
        if (!this.map.getLayer('base')) {
            this._pending[kind] = items;
            if (!this._waiting.has(kind)) {
                this._waiting.add(kind);
                this.map.once('load', () => {
                    this._waiting.delete(kind);
                    const latest = this._pending[kind];
                    delete this._pending[kind];
                    if (!this._disposed && latest) {
                        this.syncShapes(kind, latest);
                    }
                });
            }
            return;
        }
        for (const [id] of this._shapes) {
            if (id.startsWith(`${kind}:`) && !(id.slice(kind.length + 1) in items)) {
                this._removeShape(id);
            }
        }
        for (const key of Object.keys(items)) {
            const id = `${kind}:${key}`;
            const existing = this._shapes.get(id);
            if (existing) {
                const item = items[key];
                const previous = existing.shape;
                if (sameShape(previous, item)) {
                    continue;
                }
                const pathChanged = !samePath(previous.path, item.path);
                const editChanged = !!previous.edit !== !!item.edit;
                existing.shape = cloneShape(item);
                if (pathChanged) {
                    this._refresh(kind, existing);
                }
                if (editChanged || (pathChanged && previous.path.length !== item.path.length)) {
                    this._handles(kind, key, existing);
                }
                else if (pathChanged) {
                    this._positionHandles(kind, existing);
                }
                if (previous.strokeColor !== item.strokeColor) {
                    const color = item.strokeColor?.trim() ? item.strokeColor : this._options.defaultStrokeColor;
                    this.map.setPaintProperty(existing.id, 'line-color', color);
                }
                if (previous.strokeOpacity !== item.strokeOpacity) {
                    this.map.setPaintProperty(existing.id, 'line-opacity', item.strokeOpacity ?? 1);
                }
                if (previous.strokeWeight !== item.strokeWeight) {
                    this.map.setPaintProperty(existing.id, 'line-width', item.strokeWeight ?? 3);
                }
                if (kind === 'polygon' && previous.fillColor !== item.fillColor) {
                    this.map.setPaintProperty(`${existing.id}-fill`, 'fill-color', item.fillColor ?? '#3388ff');
                }
                if (kind === 'polygon' && previous.fillOpacity !== item.fillOpacity) {
                    this.map.setPaintProperty(`${existing.id}-fill`, 'fill-opacity', item.fillOpacity ?? 0.3);
                }
                continue;
            }
            const shape = cloneShape(items[key]);
            const layer = `cg-shape-${++this._sequence}`;
            const entry: IShapeEntry = {
                'id': layer,
                'shape': shape,
                'handles': [],
                'listeners': [],
            };
            this._shapes.set(id, entry);
            this.map.addSource(layer, this._inMapRealm({
                'type': 'geojson',
                'data': this._geometry(kind, shape.path),
            }));
            if (kind === 'polygon') {
                this.map.addLayer(this._inMapRealm({
                    'id': `${layer}-fill`,
                    'type': 'fill',
                    'source': layer,
                    'paint': {
                        'fill-color': shape.fillColor ?? '#3388ff',
                        'fill-opacity': shape.fillOpacity ?? 0.3,
                    },
                }));
            }
            this.map.addLayer(this._inMapRealm({
                'id': layer,
                'type': 'line',
                'source': layer,
                'paint': {
                    'line-color': shape.strokeColor?.trim() ? shape.strokeColor : this._options.defaultStrokeColor,
                    'line-opacity': shape.strokeOpacity ?? 1,
                    'line-width': shape.strokeWeight ?? 3,
                },
            }));
            const target = kind === 'polygon' ? `${layer}-fill` : layer;
            const on = (event: string, fn: (...args: any[]) => void): void => {
                this.map.on(event, target, fn);
                entry.listeners.push([event, target, fn]);
            };
            on('click', () => {
                this._options.emit(`${kind}Click`, key);
            });
            const start = (e: any): void => {
                // --- DOM 标记也会向地图冒泡事件，仅点击画布本体时才允许整图拖动 ---
                if (!entry.shape.drag || e.originalEvent.target !== this.map.getCanvas()) {
                    return;
                }
                e.preventDefault();
                this._drag = {
                    'kind': kind,
                    'key': key,
                    'start': { 'lat': e.lngLat.lat, 'lng': e.lngLat.lng },
                    'path': clonePath(entry.shape.path),
                    'moved': false,
                    'panEnabled': this.map.dragPan.isEnabled(),
                };
                this.map.dragPan.disable();
            };
            on('mousedown', start);
            on('touchstart', start);
            this._handles(kind, key, entry);
        }
    }

    /**
     * --- 删除指定图形的单个顶点并刷新编辑手柄 ---
     * @param kind 图形类型
     * @param key 图形键名
     * @param index 待删除的顶点下标
     * @returns 无返回值
     */
    public removeNode(kind: TKind, key: string, index: number): void {
        const entry = this._shapes.get(`${kind}:${key}`);
        const minNodes = kind === 'line' ? 2 : 3;
        if (!entry || !entry.shape.edit || index < 0 ||
            index >= entry.shape.path.length || entry.shape.path.length <= minNodes) {
            return;
        }
        const [old] = entry.shape.path.splice(index, 1);
        this._refresh(kind, entry);
        this._changed(kind, key, entry, 'remove', index, old);
        this._handles(kind, key, entry);
    }

    /**
     * --- 销毁地图实例、清理全部监听、标记、图形及自定义协议 ---
     * @returns 无返回值
     */
    public destroy(): void {
        this._disposed = true;
        this._endDrag(true);
        const win = this._options.container.ownerDocument.defaultView;
        win?.removeEventListener('blur', this._cancelDrag);
        win?.removeEventListener('mouseup', this._cancelDrag);
        win?.removeEventListener('touchend', this._cancelDrag);
        win?.removeEventListener('touchcancel', this._cancelDrag);
        for (const entry of this._markers.values()) {
            entry.marker.remove();
        }
        for (const entry of this._overlays.values()) {
            entry.marker.remove();
        }
        for (const id of [...this._shapes.keys()]) {
            this._removeShape(id);
        }
        this._vectorAbort.abort();
        this.map.remove();
        this._options.lib.removeProtocol(this._protocol);
    }

    /**
     * --- 判断指定栅格瓦片是否落在国内范围（低缩放级别统一走国内底图） ---
     * @param z 缩放级别
     * @param x 瓦片 X 坐标
     * @param y 瓦片 Y 坐标
     * @returns 是否属于国内范围
     */
    private _rasterTileIsChina(z: number, x: number, y: number): boolean {
        if (z < 11) {
            return true;
        }
        const n = 2 ** z;
        const point = (tx: number, ty: number): IPoint => ({
            'lng': tx / n * 360 - 180,
            'lat': Math.atan(Math.sinh(Math.PI * (1 - 2 * ty / n))) * 180 / Math.PI,
        });
        return this._options.inChina(point(x, y)) || this._options.inChina(point(x + 1, y + 1));
    }

    /**
     * --- 判断矢量瓦片覆盖的子栅格网格是否全部落在国内范围 ---
     * @param z 矢量瓦片缩放级别
     * @param x 矢量瓦片 X 坐标
     * @param y 矢量瓦片 Y 坐标
     * @param level 当前视口栅格判断级别
     * @returns 是否全部属于国内范围
     */
    private _vectorTileIsChina(z: number, x: number, y: number, level: number): boolean {
        if (z >= level) {
            return this._rasterTileIsChina(z, x, y);
        }
        const scale = 2 ** (level - z);
        for (let row = y * scale; row < (y + 1) * scale; ++row) {
            for (let col = x * scale; col < (x + 1) * scale; ++col) {
                if (!this._rasterTileIsChina(level, col, row)) {
                    return false;
                }
            }
        }
        return true;
    }

    /**
     * --- 判断当前视口在给定级别下包含的国内与海外瓦片情况 ---
     * @param level 当前视口栅格判断级别
     * @returns 视口内是否包含国内瓦片及海外瓦片
     */
    private _viewportRegion(level: number): { 'hasChina': boolean; 'hasIntl': boolean; } {
        if (level < 11) {
            return { 'hasChina': true, 'hasIntl': false };
        }
        const bounds = this.map.getBounds();
        const n = 2 ** level;
        const west = bounds.getWest();
        const east = bounds.getEast();
        const longitude = east < west ? east + 360 : east;
        const left = Math.floor((west + 180) / 360 * n);
        const right = Math.min(left + n - 1, Math.floor((longitude + 180) / 360 * n));
        const tileY = (latitude: number): number => {
            const lat = Math.max(-85.051129, Math.min(85.051129, latitude)) * Math.PI / 180;
            return Math.max(0, Math.min(n - 1, Math.floor((1 - Math.asinh(Math.tan(lat)) / Math.PI) / 2 * n)));
        };
        const top = tileY(bounds.getNorth());
        const bottom = tileY(bounds.getSouth());
        let hasChina = false;
        let hasIntl = false;
        for (let y = top; y <= bottom; ++y) {
            for (let x = left; x <= right; ++x) {
                if (this._rasterTileIsChina(level, (x % n + n) % n, y)) {
                    hasChina = true;
                }
                else {
                    hasIntl = true;
                }
                if (hasChina && hasIntl) {
                    return { 'hasChina': true, 'hasIntl': true };
                }
            }
        }
        return { 'hasChina': hasChina, 'hasIntl': hasIntl };
    }

    /**
     * --- 根据当前视口切换版权声明，并按需加载或显隐海外矢量图层 ---
     * @param reclassify 是否允许在跨国界混合视口下按新缩放级别重建矢量瓦片源
     * @returns 无返回值
     */
    private _updateProvider(reclassify = false): void {
        const zoom = this.map.getZoom();
        const z = Math.max(0, Math.round(zoom + 1));
        const n = 2 ** z;
        const center = this.map.getCenter();
        const x = Math.floor(((center.lng + 180) / 360 * n % n + n) % n);
        const lat = Math.max(-85.051129, Math.min(85.051129, center.lat)) * Math.PI / 180;
        const y = Math.max(0, Math.min(n - 1, Math.floor((1 - Math.asinh(Math.tan(lat)) / Math.PI) / 2 * n)));
        const cn = this._rasterTileIsChina(z, x, y);
        const html = cn ? cnAttributionHtml : intlAttributionHtml;
        if (html !== this._attributionHTML) {
            if (this._attribution) {
                this.map.removeControl(this._attribution);
            }
            this._attribution = new this._options.lib.AttributionControl({
                'compact': false,
                'customAttribution': html,
            });
            this.map.addControl(this._attribution, 'bottom-left');
            this._attributionHTML = html;
        }
        const region = this._viewportRegion(z);
        const needed = region.hasIntl;
        if (this._vectorLoaded) {
            if (!needed && this._vectorVisible) {
                this._setVectorVisibility(false);
            }
            // --- 仅在跨国界混合视口缩放/移动结束后重判粗矢量瓦片，避免纯海外缩放清空瓦片缓存 ---
            if (reclassify && region.hasChina && region.hasIntl && z >= 11 && this._vectorLevel !== z) {
                this.map.getSource('cg-international').setTiles(
                    this._inMapRealm([`${this._protocol}://vector/{z}/{x}/{y}/${z}`])
                );
                this._vectorLevel = z;
            }
            if (needed && !this._vectorVisible) {
                this._setVectorVisibility(true);
            }
        }
        else if (needed && !this._vectorLoading && !this._vectorFailed && this.map.getLayer('base')) {
            this._vectorLoading = true;
            this._loadVector().then((error) => {
                if (error && !this._disposed) {
                    this._vectorFailed = true;
                    this._options.emit('error', error);
                }
            }).catch((error) => {
                if (!this._disposed) {
                    this._vectorFailed = true;
                    this._options.emit('error', error);
                }
            }).finally(() => {
                this._vectorLoading = false;
                if (!this._disposed && !this._vectorLoaded && !this._vectorFailed) {
                    this._updateProvider();
                }
            });
        }
    }

    /**
     * --- 批量设置海外矢量图层可见性 ---
     * @param visible 是否可见
     * @returns 无返回值
     */
    private _setVectorVisibility(visible: boolean): void {
        for (const id of this._vectorLayers) {
            this.map.setLayoutProperty(id, 'visibility', visible ? 'visible' : 'none');
        }
        this._vectorVisible = visible;
    }

    /**
     * --- 校验并规范化海外矢量镜像主机名及端口 ---
     * @returns 合法的 host 字符串；格式非法时返回 null
     */
    private _internationalHost(): string | null {
        const trimmed = this._options.hostIntl?.trim();
        const value = trimmed && trimmed.length > 0 ? trimmed : 'tiles.openfreemap.org';
        if (/[\s\\/@?#]/.test(value)) {
            return null;
        }
        try {
            const parsed = new URL(`https://${value}`);
            if (!parsed.hostname || parsed.pathname !== '/' ||
                parsed.search || parsed.hash || parsed.username || parsed.password) {
                return null;
            }
            return parsed.host;
        }
        catch {
            return null;
        }
    }

    /**
     * --- 解析海外样式中的相对或 OpenFreeMap 资源地址，同时保留模板占位符 ---
     * @param value 原始资源地址或模板
     * @param base 相对路径基准 URL
     * @param host 目标镜像主机
     * @returns 解析后的资源 URL
     */
    private _internationalResource(value: string, base: string, host: string): string {
        const placeholders: string[] = [];
        const template = value.replace(
            /\{[^{}]+\}/g,
            (match) => `__cg_placeholder_${placeholders.push(match) - 1}__`
        );
        const url = new URL(template, base);
        if (url.hostname === 'tiles.openfreemap.org') {
            url.protocol = 'https:';
            url.host = host;
        }
        return url.href.replace(/__cg_placeholder_(\d+)__/g, (_, index: string) => placeholders[Number(index)]);
    }

    /**
     * --- 拉取海外矢量样式与 TileJSON 并挂载对应图层 ---
     * @returns 成功或中途跳过返回 null，失败返回对应错误对象
     */
    private async _loadVector(): Promise<Error | null> {
        const host = this._internationalHost();
        if (!host) {
            return new Error('Invalid overseas map host');
        }
        const styleUrl = `https://${host}/styles/liberty`;
        let style: any;
        let data: any;
        let source: string;
        try {
            const response = await fetch(styleUrl, { 'signal': this._vectorAbort.signal });
            if (!response.ok) {
                return new Error(`Vector style request failed: ${response.status}`);
            }
            style = await response.json();
            if (this._disposed || !this._viewportRegion(Math.max(0, Math.round(this.map.getZoom() + 1))).hasIntl) {
                return null;
            }
            source = this._internationalResource(style.sources.openmaptiles.url, styleUrl, host);
            const tilejson = await fetch(source, { 'signal': this._vectorAbort.signal });
            if (!tilejson.ok) {
                return new Error(`Vector TileJSON request failed: ${tilejson.status}`);
            }
            data = await tilejson.json();
        }
        catch (error) {
            return error instanceof Error ? error : new Error(String(error));
        }
        const tiles: string[] = data.tiles.map((url: string) => this._internationalResource(url, source, host));
        const maxzoom = data.maxzoom ?? 14;
        if (this._disposed || !this._viewportRegion(Math.max(0, Math.round(this.map.getZoom() + 1))).hasIntl) {
            return null;
        }
        if (!tiles.length) {
            return new Error('Vector TileJSON has no tiles');
        }
        this._vectorTiles = tiles;
        this.map.setGlyphs(this._internationalResource(style.glyphs, styleUrl, host));
        const sprite = Array.isArray(style.sprite)
            ? style.sprite.map((entry: { 'id': string; 'url': string; }) => ({
                ...entry,
                'url': this._internationalResource(entry.url, styleUrl, host),
            }))
            : this._internationalResource(style.sprite, styleUrl, host);
        this.map.setSprite(this._inMapRealm(sprite));
        const installed: string[] = [];
        const level = Math.max(0, Math.round(this.map.getZoom() + 1));
        try {
            this.map.addSource('cg-international', this._inMapRealm({
                'type': 'vector',
                'tiles': [`${this._protocol}://vector/{z}/{x}/{y}/${level}`],
                'minzoom': 9,
                'maxzoom': maxzoom,
            }));
            for (const layer of style.layers) {
                if ((layer.source !== 'openmaptiles' && layer.type !== 'background') ||
                    (layer.maxzoom !== undefined && layer.maxzoom <= 9.5)) {
                    continue;
                }
                layer.id = `cg-international-${layer.id}`;
                if (layer.source) {
                    layer.source = 'cg-international';
                }
                layer.minzoom = Math.max(9.5, layer.minzoom ?? 0);
                layer.layout = { ...layer.layout, 'visibility': 'none' };
                this.map.addLayer(this._inMapRealm(layer), 'base');
                installed.push(layer.id);
            }
        }
        catch (error) {
            for (const id of installed.reverse()) {
                if (this.map.getLayer(id)) {
                    this.map.removeLayer(id);
                }
            }
            if (this.map.getSource('cg-international')) {
                this.map.removeSource('cg-international');
            }
            return error instanceof Error ? error : new Error(String(error));
        }
        this._vectorLayers = installed;
        this._vectorLevel = level;
        this._vectorLoaded = true;
        this._updateProvider();
        return null;
    }

    /**
     * --- 将对象序列化到 MapLibre 所在 iframe 的 realm，避免 Worker 序列化器拒收跨帧对象 ---
     * @param value 待转换的数据
     * @returns iframe realm 内的等价副本
     */
    private _inMapRealm<T>(value: T): T {
        const realm = this._options.container.ownerDocument.defaultView!;
        return realm.JSON.parse(JSON.stringify(value)) as T;
    }

    /**
     * --- 构造折线或多边形对应的 GeoJSON Feature ---
     * @param kind 图形类型
     * @param path 顶点路径
     * @returns GeoJSON Feature 对象
     */
    private _geometry(kind: TKind, path: IPoint[]): any {
        const coords = path.map((p) => [p.lng, p.lat]);
        if (kind === 'polygon' && coords.length) {
            coords.push(coords[0]);
        }
        const geometry = kind === 'line'
            ? { 'type': 'LineString', 'coordinates': coords }
            : { 'type': 'Polygon', 'coordinates': [coords] };
        return {
            'type': 'Feature',
            'properties': {},
            'geometry': geometry,
        };
    }

    /**
     * --- 用最新路径刷新图形对应的 GeoJSON 数据源 ---
     * @param kind 图形类型
     * @param entry 图形状态条目
     * @returns 无返回值
     */
    private _refresh(kind: TKind, entry: IShapeEntry): void {
        this.map.getSource(entry.id)?.setData(this._inMapRealm(this._geometry(kind, entry.shape.path)));
    }

    /**
     * --- 重建可编辑图形的顶点与中点拖动手柄 ---
     * @param kind 图形类型
     * @param key 图形键名
     * @param entry 图形状态条目
     * @returns 无返回值
     */
    private _handles(kind: TKind, key: string, entry: IShapeEntry): void {
        for (const handle of entry.handles) {
            handle.remove();
        }
        entry.handles = [];
        if (!entry.shape.edit) {
            return;
        }
        const points = entry.shape.path;
        const add = (p: IPoint, index: number, midpoint: boolean): void => {
            const el = this._options.container.ownerDocument.createElement('div');
            Object.assign(el.style, {
                'width': midpoint ? '9px' : '12px',
                'height': midpoint ? '9px' : '12px',
                'border': '2px solid #fff',
                'borderRadius': '50%',
                'background': midpoint ? '#8aaeea' : '#326fd1',
                'cursor': 'pointer',
                'boxShadow': '0 0 3px #333',
            });
            const marker = new this._options.lib.Marker({
                'element': el,
                'draggable': true,
            }).setLngLat([p.lng, p.lat]).addTo(this.map);
            entry.handles.push(marker);
            marker.on('dragstart', () => {
                if (midpoint) {
                    entry.shape.path.splice(index, 0, { 'lat': p.lat, 'lng': p.lng });
                    this._changed(kind, key, entry, 'insert', index);
                }
            });
            marker.on('drag', () => {
                const v = marker.getLngLat();
                entry.shape.path[index] = { 'lat': v.lat, 'lng': v.lng };
                this._refresh(kind, entry);
                if (!midpoint) {
                    this._positionHandles(kind, entry);
                }
                this._changed(kind, key, entry, 'update', index);
                this._options.emit(`${kind}Drag`, key);
            });
            marker.on('dragend', () => {
                this._handles(kind, key, entry);
                this._options.emit(`${kind}Dragend`, key);
            });
            if (!midpoint) {
                el.addEventListener('pointerdown', (e) => {
                    this._options.nodeMenu(kind, key, index, e);
                });
            }
        };
        for (let i = 0; i < points.length; ++i) {
            const p = points[i];
            add(p, i, false);
            if (i + 1 < points.length || (kind === 'polygon' && points.length > 2)) {
                const next = points[(i + 1) % points.length];
                add({ 'lat': (p.lat + next.lat) / 2, 'lng': (p.lng + next.lng) / 2 }, i + 1, true);
            }
        }
    }

    /**
     * --- 按当前路径就地更新全部编辑手柄的坐标 ---
     * @param kind 图形类型
     * @param entry 图形状态条目
     * @returns 无返回值
     */
    private _positionHandles(kind: TKind, entry: IShapeEntry): void {
        const points = entry.shape.path;
        let handle = 0;
        for (let index = 0; index < points.length; ++index) {
            const point = points[index];
            entry.handles[handle++]?.setLngLat([point.lng, point.lat]);
            if (index + 1 < points.length || (kind === 'polygon' && points.length > 2)) {
                const next = points[(index + 1) % points.length];
                entry.handles[handle++]?.setLngLat([(point.lng + next.lng) / 2, (point.lat + next.lat) / 2]);
            }
        }
    }

    /**
     * --- 更新快照并向调用方同步图形路径变更 ---
     * @param kind 图形类型
     * @param key 图形键名
     * @param entry 图形状态条目
     * @param action 变更类型
     * @param index 涉及的顶点下标
     * @param old 被删除的旧顶点坐标
     * @returns 无返回值
     */
    private _changed(
        kind: TKind, key: string, entry: IShapeEntry,
        action: 'update' | 'insert' | 'remove', index?: number, old?: IPoint
    ): void {
        const path = clonePath(entry.shape.path);
        this._options.pathChange(kind, key, path, action, index, old);
    }

    /**
     * --- 处理整图拖动过程中的指针移动 ---
     * @param e MapLibre 指针事件
     * @returns 无返回值
     */
    private _moveShape(e: any): void {
        const drag = this._drag;
        if (!drag) {
            return;
        }
        const entry = this._shapes.get(`${drag.kind}:${drag.key}`);
        if (!entry) {
            return;
        }
        drag.moved = true;
        const lat = e.lngLat.lat - drag.start.lat;
        const lng = e.lngLat.lng - drag.start.lng;
        entry.shape.path = drag.path.map((p) => ({ 'lat': p.lat + lat, 'lng': p.lng + lng }));
        this._refresh(drag.kind, entry);
        this._positionHandles(drag.kind, entry);
        this._changed(drag.kind, drag.key, entry, 'update');
        this._options.emit(`${drag.kind}Drag`, drag.key);
    }

    /**
     * --- 结束整图拖动并恢复地图平移状态 ---
     * @param cancel 是否为强制取消
     * @returns 无返回值
     */
    private _endDrag(cancel = false): void {
        if (!this._drag) {
            return;
        }
        const { kind, key, moved, panEnabled } = this._drag;
        this._drag = undefined;
        if (panEnabled) {
            this.map.dragPan.enable();
        }
        const entry = this._shapes.get(`${kind}:${key}`);
        if (!cancel && entry) {
            this._handles(kind, key, entry);
        }
        if (!cancel && moved) {
            this._options.emit(`${kind}Dragend`, key);
        }
    }

    /**
     * --- 移除指定图形的手柄、事件监听、图层与数据源 ---
     * @param id 内部图形标识（`kind:key`）
     * @returns 无返回值
     */
    private _removeShape(id: string): void {
        const entry = this._shapes.get(id);
        if (!entry) {
            return;
        }
        if (this._drag && id === `${this._drag.kind}:${this._drag.key}`) {
            this._endDrag(true);
        }
        for (const handle of entry.handles) {
            handle.remove();
        }
        for (const [e, layer, fn] of entry.listeners) {
            this.map.off(e, layer, fn);
        }
        if (this.map.getLayer(entry.id)) {
            this.map.removeLayer(entry.id);
        }
        if (this.map.getLayer(`${entry.id}-fill`)) {
            this.map.removeLayer(`${entry.id}-fill`);
        }
        if (this.map.getSource(entry.id)) {
            this.map.removeSource(entry.id);
        }
        this._shapes.delete(id);
    }
}
