import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { sizeFormat } from '../../lib/tool/helper.js';

const root = path.resolve(import.meta.dirname, '../../..');
const codePath = path.join(root, 'dist/sources/control/file/code.js');
const source = fs.readFileSync(codePath, 'utf8')
    .replace(/^import \* as clickgo from ['"]clickgo['"];?/m, '')
    .replace(/export default class /, 'class FileControl ');

const alerts = [];
const clickgoStub = {
    'control': {
        'AbstractControl': class {
            constructor() {
                this.locale = 'sc';
                this.emitted = [];
            }
            propArray(name) {
                const v = this.props[name];
                return Array.isArray(v) ? v : (v ? [v] : []);
            }
            propBoolean(name) {
                const v = this.props[name];
                return v === true || v === 'true' || v === '';
            }
            propNumber(name) {
                const n = Number(this.props[name] ?? 0);
                return Number.isFinite(n) ? n : 0;
            }
            emit(name, payload) {
                this.emitted.push([name, payload]);
            }
        }
    },
    'form': {
        'alert': (msg, type) => { alerts.push([msg, type]); }
    },
    'tool': {
        'sizeFormat': sizeFormat
    }
};

const factory = vm.runInNewContext(`(clickgo) => {\n${source}\nreturn FileControl;\n}`);
const FileControl = factory(clickgoStub);

function makeFile(name, size) {
    return { 'name': name, 'size': size };
}

// 1. 合法文件通过
{
    alerts.length = 0;
    const ctrl = new FileControl();
    ctrl.props.accept = ['png', 'jpg'];
    ctrl.props.maxFileSize = 2 * 1024 * 1024;
    ctrl.props.maxTotalSize = 4 * 1024 * 1024;
    ctrl.props.maxCount = 2;
    assert.equal(ctrl.validateFiles([makeFile('a.PNG', 1024), makeFile('b.jpg', 2048)]), true);
    assert.equal(alerts.length, 0);
    assert.equal(ctrl.emitted.length, 0);
}

// 2. 扩展名拦截（绕过系统弹窗）
{
    alerts.length = 0;
    const ctrl = new FileControl();
    ctrl.props.accept = ['png', 'jpg'];
    assert.equal(ctrl.validateFiles([makeFile('evil.exe', 100)]), false);
    assert.equal(alerts.length, 1);
    assert.equal(alerts[0][0], '不支持的文件格式');
    assert.equal(alerts[0][1], 'warning');
    assert.equal(ctrl.emitted[0][0], 'reject');
    assert.equal(ctrl.emitted[0][1].code, 'ext');
}

// 3. 空文件拦截
{
    alerts.length = 0;
    const ctrl = new FileControl();
    assert.equal(ctrl.validateFiles([makeFile('empty.png', 0)]), false);
    assert.equal(ctrl.emitted[0][1].code, 'empty');
    ctrl.props.allowEmpty = true;
    assert.equal(ctrl.validateFiles([makeFile('empty.png', 0)]), true);
}

// 4. 单文件体积、总体积、数量上限与英文回退
{
    alerts.length = 0;
    const ctrl = new FileControl();
    ctrl.locale = 'en';
    ctrl.props.maxFileSize = 2 * 1024 * 1024;
    assert.equal(ctrl.validateFiles([makeFile('big.png', 3 * 1024 * 1024)]), false);
    assert.equal(alerts[0][0], 'File size cannot exceed 2 MB');
    assert.equal(ctrl.emitted[0][1].code, 'file_size');

    alerts.length = 0;
    ctrl.emitted.length = 0;
    ctrl.props.maxTotalSize = 3 * 1024 * 1024;
    assert.equal(ctrl.validateFiles([makeFile('a.png', 2 * 1024 * 1024), makeFile('b.png', 2 * 1024 * 1024)]), false);
    assert.equal(alerts[0][0], 'Total file size cannot exceed 3 MB');
    assert.equal(ctrl.emitted[0][1].code, 'total_size');

    alerts.length = 0;
    ctrl.emitted.length = 0;
    ctrl.props.maxCount = 1;
    ctrl.props.alert = false;
    assert.equal(ctrl.validateFiles([makeFile('a.png', 100), makeFile('b.png', 100)]), false);
    assert.equal(alerts.length, 0);
    assert.equal(ctrl.emitted[0][1].code, 'count');
}

console.log('File control validation tests passed.');
