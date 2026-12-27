// test/patches.js

const assert = require('node:assert/strict')
const M = require('..')

const cases = [
  ['hello', 'hello'],
  ['🙂a𝄞b', '🙂é𝄞b'],
  ['', '東京'],
  ['remove', ''],
  [{ z: 1, a: { text: '🙂hello', list: [1, 2] } },
    { a: { text: '🙂world', list: [2, 1, 3] }, b: null }],
  [[1, { text: 'old' }], [{ text: 'new' }, 1]],
  [null, false],
  [1, { x: [2] }],
  [{}, { ['__proto__']: { own: true }, constructor: 'safe' }],
]
for (const [base, result] of cases) {
  const patch = M.diff(base, result)
  assert.deepEqual(M.apply(base, JSON.parse(JSON.stringify(patch))), result)
  assert.deepEqual(M.apply(result, M.reverse(base, patch)), base)
  assert.deepEqual(M.diff(base, result), patch)
}
assert.deepEqual(M.diff({ z: 1, a: 2 }, { a: 3, z: 4 }).ops
  .map(op => op.path), [['a'], ['z']])
assert.deepEqual(M.diff('🙂a', '🙂b').ops[0].splice, [2, 1, 'b'])
assert.equal(M.make([1], [2]), null)
assert.equal(M.make('same', 'same'), null)
assert.throws(() => M.applyLegacy({}, { version: 1, ops: [] }),
  { code: 'PATCH_INVALID' })
assert.throws(() => M.apply('wrong', M.diff('old', 'new'),
  { expectedBase: 'old' }), { code: 'PATCH_CONFLICT' })
let reads = 0
const getter = Object.defineProperty({}, 'x', {
  enumerable: true, get() { reads++; return 1 },
})
const cycle = {}
cycle.self = cycle
for (const value of [getter, cycle, [ , 1], undefined, -0, Infinity,
  new Date(), new Uint8Array(1)]) {
  assert.throws(() => M.diff({}, value), { code: 'PATCH_INVALID' })
}
assert.equal(reads, 0)
for (const op of [
  { op: 'delete', path: ['constructor', 'prototype'] },
  { op: 'text', path: [], splice: [1, 900, 'x'] },
  { op: 'set', path: [1], value: 2 },
  { op: 'set', path: ['x'], value: 2, extra: true },
]) assert.throws(() => M.apply({}, { version: 1, ops: [op] }),
  { code: 'PATCH_INVALID' })
assert.equal({}.own, undefined)
const base = { x: 'a', list: [1] }
const patch = M.diff(base, { x: 'b', list: [2] })
const result = M.apply(base, patch)
result.list.push(3)
assert.deepEqual(patch.ops[0].value, [2])
assert.deepEqual(base, { x: 'a', list: [1] })
console.log('Mosdif patch, reversal, safety and conflict vectors passed')
