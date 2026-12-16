// Run after TypeScript compilation: node dist/abox/test/tool-draft.mjs
import assert from 'node:assert/strict';
import { clone, createDraft } from '../../lib/tool.js';

// --- 1. 初始隔离与改回自动恢复非脏态 ---
const seed = {
    'enabled': true,
    'region': ['ap-east'],
    'nested': { 'a': 1, 'b': 'x' },
    'tab': 'general',
};
const draft = createDraft(seed, { 'ignore': ['tab'] });

seed.enabled = false;
seed.region.push('us-west');
assert.equal(draft.isDirty(), false, 'Mutating original seed must not affect draft or snapshot');

// --- 2. 忽略字段变化不触发脏状态 ---
draft.data.tab = 'danger';
assert.equal(draft.isDirty(), false, 'Ignored top-level keys must not trigger dirty state');

// --- 3. 嵌套字段改动触发脏状态，改回原值自动收起 ---
draft.data.region.push('eu-central');
assert.equal(draft.isDirty(), true);
draft.data.region.pop();
assert.equal(draft.isDirty(), false);

// --- 4. 对象键顺序不同不误判为脏 ---
draft.data.nested = { 'b': 'x', 'a': 1 };
assert.equal(draft.isDirty(), false, 'Different key order with equal values must not be dirty');

// --- 5. discard 一键回退并保持快照隔离 ---
draft.data.nested.a = 99;
assert.equal(draft.isDirty(), true);
draft.discard();
assert.equal(draft.isDirty(), false);
assert.equal(draft.data.nested.a, 1);
draft.data.nested.a = 42;
assert.equal(draft.snapshot.nested.a, 1, 'Mutating discarded data must not pollute snapshot');

// --- 6. commit 更新快照 ---
draft.commit();
assert.equal(draft.isDirty(), false);
assert.equal(draft.snapshot.nested.a, 42);

// --- 7. init 模拟异步接口回填重置快照 ---
draft.init({
    'enabled': false,
    'region': ['us-west'],
    'nested': { 'a': 7, 'b': 'y' },
    'tab': 'general',
});
assert.equal(draft.isDirty(), false);
assert.equal(draft.data.enabled, false);
assert.deepEqual(draft.data.region, ['us-west']);

// --- 8. 模拟 ClickGo Form 的 lTool.clone(idata) 多窗体实例隔离 ---
const formA = clone({ 'draft': createDraft({ 'count': 1, 'tags': ['a'] }) });
const formB = clone({ 'draft': createDraft({ 'count': 1, 'tags': ['a'] }) });
formA.draft.data.tags.push('b');
assert.equal(formA.draft.isDirty(), true);
assert.equal(formB.draft.isDirty(), false, 'Cloned draft instances must stay isolated');
formA.draft.discard();
assert.equal(formA.draft.isDirty(), false);
assert.deepEqual(formA.draft.data.tags, ['a']);

// --- 9. 自定义 equals ---
const trimmed = createDraft({ 'name': 'hello' }, {
    equals: (cur, snap) => cur.name.trim() === snap.name.trim(),
});
trimmed.data.name = '  hello  ';
assert.equal(trimmed.isDirty(), false);
trimmed.data.name = 'world';
assert.equal(trimmed.isDirty(), true);

console.log('Tool createDraft snapshot, dirty check, discard, commit and clone-isolation checks passed.');
