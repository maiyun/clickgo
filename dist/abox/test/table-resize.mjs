// Run after compiling and packaging the Table control: node dist/abox/test/table-resize.mjs
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { runInNewContext } from 'node:vm';
import JSZip from 'jszip';

const archive = await JSZip.loadAsync(await readFile(new URL('../../control/table.cgc', import.meta.url)));
const code = await archive.file('table/code.js').async('string');
let resize;
class AbstractControl {
    slots = {};
    watchers = [];
    refs = {};
    localeDirection = 'ltr';

    slotsAll(name) { return this.slots[name]; }
    propBoolean(name) { return this.props[name] === true || this.props[name] === 'true'; }
    watch(get, change) { this.watchers.push({ get, change }); }
    async nextTick() {}
}

const clickgo = {
    control: { AbstractControl },
    dom: {
        getScrollLeft(el) {
            assert.ok(el, 'A missing header must not be read');
            return el.scrollLeft;
        },
        setScrollInlineOffset(el, value) {
            assert.ok(el, 'A missing header must not be written');
            el.scrollLeft = value;
        }
    },
    modules: { pointer: { resize(event, options) { resize = options; } } }
};
const Table = runInNewContext(`${code}\nemodule`, { clickgo: { modules: { clickgo } } });
const table = new Table();
table.props.split = 'true';
table.slots.default = [
    { key: 'device', props: { label: 'Device' } },
    { key: 'signal', props: { label: 'Signal', minWidth: 130 } },
    { key: 'time', props: { label: 'Time' } },
    { key: 'action', props: { label: 'Action', width: 95 } }
];
table.refreshHeader();
table.onMounted();

const localeWatcher = table.watchers.find(watcher => watcher.get === 'locale');
assert.ok(localeWatcher);
await localeWatcher.change();
assert.equal(table.fixedIndexVersion, 1, 'Locale changes still refresh fixed-column indexes without a header');
table.updateScrollLeft(20);

table.slots.default = [];
table.refreshHeader();
await localeWatcher.change();
assert.equal(table.fixedIndexVersion, 2, 'Empty tables can change locale without reading a missing header');

table.slots.default = [
    { key: 'device', props: { label: 'Device' } },
    { key: 'signal', props: { label: 'Signal', minWidth: 130 } },
    { key: 'time', props: { label: 'Time' } },
    { key: 'action', props: { label: 'Action', width: 95 } }
];
table.refreshHeader();
const header = { children: [], scrollLeft: 0 };
table.refs.header = header;
const rendered = [225.5, 231.25, 218, 95];
header.children = rendered.map(width => ({
    parentElement: header,
    isConnected: true,
    getBoundingClientRect: () => ({ width })
}));
const event = { currentTarget: { parentNode: header.children[1] } };

table.updateScrollLeft(12);
assert.equal(table.scrollLeft, 12, 'Rendered headers still receive horizontal scroll updates');
await localeWatcher.change();
assert.equal(table.scrollLeft, 12, 'Locale changes preserve the rendered header scroll position');

table.bindResize(event, 1);
assert.equal(resize.border, 'r');
assert.equal(resize.minWidth, 130);
resize.move(0, 0, rendered[1]);
assert.deepEqual([...table.widthMap], [0, 0, 0, 95], 'No horizontal movement should keep automatic widths');
resize.move(0, 0, 156.25);
assert.deepEqual([...table.widthMap], [225.5, 156.25, 218, 95], 'Only the dragged column changes width');

table.refreshHeader();
assert.deepEqual([...table.widthMap], [225.5, 156.25, 218, 95], 'New rows keep manually resized columns');
resize.move(0, 0, 176.25);
assert.deepEqual([...table.widthMap], [225.5, 176.25, 218, 95], 'Dragging continues if rows remount during the gesture');

table.setHeaderWidth(3, 110);
table.props.split = 'false';
const splitWatcher = table.watchers.at(-1);
const split = splitWatcher.get();
assert.equal(split, false);
splitWatcher.change(split);
resize.move(0, 0, 186.25);
assert.deepEqual([...table.widthMap], [0, 0, 0, 110], 'Disabling split restores configured widths and invalidates the gesture');

table.props.split = true;
table.localeDirection = 'rtl';
table.bindResize(event, 1);
assert.equal(resize.border, 'l');
resize.move(0, 0, 180);
table.slots.default.reverse();
table.refreshHeader();
resize.move(0, 0, 190);
assert.deepEqual([...table.widthMap], [95, 0, 0, 0], 'Reordering columns resets widths and invalidates the gesture');
console.log('Table empty-header locale, resize, row remounts, split reset and RTL direction checks passed.');
