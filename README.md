# Mosdif

[![npm version](https://img.shields.io/npm/v/mosdif)](https://www.npmjs.com/package/mosdif)
[![npm downloads](https://img.shields.io/npm/dw/mosdif)](https://www.npmjs.com/package/mosdif)
[![license](https://img.shields.io/npm/l/mosdif)](LICENSE)

[Repository](https://github.com/basedwon/mosdif) · [Issues](https://github.com/basedwon/mosdif/issues) · [Changelog](CHANGELOG.md)
Deterministic, dependency-free patches for text, JSON objects and mixed data.
Mosdif runs in Node.js and browsers using the same patch grammar. It is useful
when you want a compact, portable change description, not a collaborative
merge engine.

## Install

```sh
npm install mosdif
```

Use Node 16 or newer or a modern browser. The runtime has no dependencies.

## Quick start

```js
const { diff, apply, reverse } = require('mosdif')

// Text
const text = diff('Hello 🙂', 'Hello world 🙂')
console.log(apply('Hello 🙂', text)) // Hello world 🙂

// Objects
const before = { name: 'Ada', active: true, obsolete: 1 }
const after = { name: 'Ada L.', active: true, count: 2 }
const object = diff(before, after)
console.log(apply(before, object))

// Text inside nested objects, arrays and other JSON values
const base = { doc: { title: 'Draft', text: 'First paragraph' },
  items: [1, 2] }
const next = { doc: { title: 'Draft', text: 'First paragraph revised' },
  items: [2, 1] }
const patch = diff(base, next)
const result = apply(base, patch, { expectedBase: base })
const restored = apply(result, reverse(base, patch))
console.log(result, restored)
```

The patch and resulting values are detached from the inputs. Serialize a
patch with ordinary JSON; apply it to a matching independently retained base.

## Patch format

```json
{
  "version": 1,
  "ops": [
    { "op": "set", "path": ["count"], "value": 2 },
    { "op": "delete", "path": ["obsolete"] },
    { "op": "text", "path": ["title"], "splice": [5, 0, " world"] }
  ]
}
```

Paths are arrays of own object-property names; intermediate objects must
already exist. A root operation has an empty path and must be the only
operation. A text splice is `[start, deleteCount, insert]`, in JavaScript
UTF-16 code units, rather than grapheme or byte offsets. The generator
finds the common prefix and suffix by Unicode code points. Operations
are emitted in sorted object-key order; arrays retain their original order
and are replaced as whole values. An unchanged input yields empty ops.

## API

| Function | Contract |
| --- | --- |
| `diff(base, result)` | Returns a versioned portable patch for two valid JSON values. |
| `apply(base, patch, options?)` | Validates operations and applies them to a detached base. |
| `reverse(base, patch)` | Returns a patch from the applied result back to the original base. |
| `make(base, result)` | Selective DBed-compatible v1 patch for changed text or object roots; otherwise null. |
| `applyLegacy(base, patch)` | Applies the existing selective v1 grammar (no empty ops or root replacement). |

### Conflict handling and safety

```js
const { diff, apply } = require('mosdif')
const saved = { text: 'old' }
const patch = diff(saved, { text: 'new' })
try {
  apply({ text: 'concurrent edit' }, patch, { expectedBase: saved })
} catch (error) {
  console.log(error.code) // PATCH_CONFLICT
}
```

Supply a trusted retained expected base, not the newly read value; omission
does not detect semantically conflicting edits. Invalid patch shapes, paths
or text bounds reject with `PATCH_INVALID`. Valid values are portable JSON
trees of finite numbers (except negative zero), strings, booleans, null,
dense arrays and plain objects. Accessors, cycles, sparse arrays, non-JSON
objects and other lossy inputs are rejected. Own-property operations do not
traverse inherited prototypes. Reversal requires the original base, not
just the forward patch.

### Algorithmic limits

Text differences use one prefix/suffix splice per changed string, not
multiple minimal-edit hunks, fuzzy matching, OT or CRDTs. Arrays replace as
ordered values rather than generating per-index changes. There is no
automatic three-way merge, authentication, persistent history, reference
extraction or I/O. DBed supplies those storage-side reference, verification
and transaction responsibilities separately.

## Browser usage

Browser-aware imports select the generated isomorphic ESM distribution:

```js
import Mosdif from 'mosdif'
const patch = Mosdif.diff('old', 'new')
console.log(Mosdif.apply('old', patch))
```

Use a bundler/import map for the bare package name; for direct browser
modules import the local `dist/mosdif.mjs` URL or
`https://cdn.jsdelivr.net/npm/mosdif@0.1.0/dist/mosdif.mjs`.

```html
<script src="https://cdn.jsdelivr.net/npm/mosdif@0.1.0/dist/mosdif.js"></script>
<script>
  const patch = Mosdif.diff('old', 'new')
  console.log(Mosdif.apply('old', patch))
</script>
```

## Examples and development

Run [examples/patch.js](examples/patch.js) from the package root with
`node examples/patch.js`. In the GitHub source checkout, `npm test`
runs deterministic patch, reversal, malformed-input and conflict vectors.
The source checkout's `build/README.md` describes the locked browser build.
The independently downloadable distributions include the MIT license.

[MIT license](LICENSE).
