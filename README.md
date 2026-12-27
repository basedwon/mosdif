# Mosdif

[![npm version](https://img.shields.io/npm/v/mosdif)](https://www.npmjs.com/package/mosdif) [![npm downloads](https://img.shields.io/npm/dw/mosdif)](https://www.npmjs.com/package/mosdif) [![MIT license](https://img.shields.io/npm/l/mosdif)](https://github.com/basedwon/mosdif/blob/master/LICENSE)

[GitHub](https://github.com/basedwon/mosdif) · [npm](https://www.npmjs.com/package/mosdif) · [Changelog](https://github.com/basedwon/mosdif/blob/master/CHANGELOG.md)

**Describe what changed, then apply the change anywhere.**

Mosdif is a small JavaScript library for creating and applying portable patches to text, JSON objects and nested data. Instead of sending or storing a whole document after every edit, you can describe the changes as JSON and apply them to the original value.

It uses the same deterministic patch format in Node.js and the browser, with no runtime dependencies. It is designed for applications that control their own document revisions, not for real-time collaborative merging.

## Why Mosdif?

- Record changes to notes, configuration, settings and JSON documents.
- Send a patch to another process or device rather than an entire document.
- Reconstruct a prior value using a reverse patch and the original base.
- Check a retained base before applying a change to detect conflicting edits.

## Get started

```sh
npm install mosdif
```

```js
const { diff, apply, reverse } = require('mosdif')

const before = { title: 'Draft', text: 'Hello 🙂' }
const after = { title: 'Final', text: 'Hello world 🙂' }

const patch = diff(before, after)
const result = apply(before, patch)
console.log(result) // { title: 'Final', text: 'Hello world 🙂' }

const undo = reverse(before, patch)
console.log(apply(result, undo)) // original document
```

Text alone works just as well:

```js
const { diff, apply } = require('mosdif')

const patch = diff('Hello', 'Hello world')
console.log(apply('Hello', patch)) // Hello world
```

A patch is ordinary JSON. Serialize it with `JSON.stringify(patch)`, store or transmit it, and apply it against the matching base. Inputs are not mutated.

## In the browser

With a browser-aware bundler (or an import map):

```js
import Mosdif from 'mosdif'

const patch = Mosdif.diff('Draft', 'Final')
console.log(Mosdif.apply('Draft', patch))
```

Or load the standalone script directly:

```html
<script src="https://cdn.jsdelivr.net/npm/mosdif@0.1.1/dist/mosdif.js"></script>
<script>
  const patch = Mosdif.diff('Draft', 'Final')
  console.log(Mosdif.apply('Draft', patch))
</script>
```

For native browser modules, use the [ES module](https://cdn.jsdelivr.net/npm/mosdif@0.1.1/dist/mosdif.mjs) instead.

## API at a glance

| Function | What it does |
| --- | --- |
| `diff(base, result)` | Create a versioned patch between JSON values. |
| `apply(base, patch, options?)` | Validate and apply the patch to a detached copy. |
| `reverse(base, patch)` | Generate an inverse patch using the original base. |
| `make(base, result)` | Generate a selective DBed-compatible patch for changed text or objects. |
| `applyLegacy(base, patch)` | Apply the selective v1 format. |

Use `apply(current, patch, { expectedBase: saved })` to refuse a conflicting edit. `saved` must be the independently retained original base. Without this option, Mosdif does not know whether another edit has occurred.

## Compatibility and limits

Node.js 16+ and modern browsers. Mosdif handles portable JSON values: plain objects, dense arrays, strings, booleans, null and finite numbers other than negative zero. It rejects malformed patches and unsupported values rather than silently converting them.

Text changes use one prefix/suffix splice per changed string; arrays are replaced as ordered values. Mosdif is not a minimal-edit diff, OT/CRDT, three-way merge, persistence engine or authentication layer. Reverse patches require the original base.

Learn more in the [patch format and API reference](https://github.com/basedwon/mosdif/blob/master/docs/API.md), or run the [patch example](https://github.com/basedwon/mosdif/blob/master/examples/patch.js). The source checkout includes a standalone regression suite (`npm test`) and [reproducible browser build instructions](https://github.com/basedwon/mosdif/blob/master/build/README.md).

## Related projects

Mosdif stands on its own. [DBed](https://github.com/basedwon/dbed) uses it for revisions and patch-backed data history.

| Library | Purpose | Links |
| --- | --- | --- |
| DBed | Local database with schemas, transactions and history | [GitHub](https://github.com/basedwon/dbed) · [npm](https://www.npmjs.com/package/dbed) |
| Levelplane | Persistent ordered key/value storage | [GitHub](https://github.com/basedwon/levelplane) · [npm](https://www.npmjs.com/package/levelplane) |
| Starfort | Declarative access policies | [GitHub](https://github.com/basedwon/starfort) · [npm](https://www.npmjs.com/package/starfort) |

MIT licensed.
