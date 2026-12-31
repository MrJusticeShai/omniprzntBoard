const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const html = fs.readFileSync('index.html', 'utf8');
const source = html.slice(html.indexOf('function momentIdentity('), html.indexOf("var moments = Array.isArray(ld('f_moments'"));
function context(history = []) {
  const ctx = {ld: () => history};
  vm.createContext(ctx);
  vm.runInContext(source, ctx);
  return ctx;
}
test('recovery retains entries missing from the newest snapshot', () => {
  const a = {title:'A', date:'2026-01-01', body:'first'};
  const b = {title:'B', date:'2026-01-02', body:'second'};
  const ctx = context([{items:[a,b]}, {items:[b]}]);
  assert.equal(ctx.recoverMomentHistory().length, 2);
  assert.equal(ctx.mergeMoments([], ctx.recoverMomentHistory()).length, 2);
});
test('remote edits take precedence and distinct same-title entries survive', () => {
  const ctx = context();
  const old = {title:'Day',date:'2026-01-01',body:'one'};
  const edited = {...old,id:ctx.momentIdentity(old),body:'edited'};
  const other = {...old,body:'two'};
  const merged = ctx.mergeMoments([edited], [old,other]);
  assert.equal(merged.length, 2);
  assert.equal(merged[0].body, 'edited');
});
