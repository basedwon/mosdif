// examples/patch.js

const { diff, apply, reverse } = require('..')
const base = { text: 'hello 🙂', list: [1, 2] }
const next = { text: 'hello world 🙂', list: [2, 1] }
const patch = diff(base, next)
console.log(patch, apply(base, patch), apply(next, reverse(base, patch)))
