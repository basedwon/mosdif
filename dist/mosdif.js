/*! Mosdif (MIT)
MIT License

Copyright (c) Basedwon

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
*/
var Mosdif = (function () {
	'use strict';

	function getDefaultExportFromCjs (x) {
		return x && x.__esModule && Object.prototype.hasOwnProperty.call(x, 'default') ? x['default'] : x;
	}

	var mosdif$1;
	var hasRequiredMosdif;

	function requireMosdif () {
		if (hasRequiredMosdif) return mosdif$1;
		hasRequiredMosdif = 1;
		// lib/mosdif.js

		const own = (value, key) => Object.prototype.hasOwnProperty.call(value, key);
		const plain = value => value !== null && typeof value === 'object' &&
		  [null, Object.prototype].includes(Object.getPrototypeOf(value));

		function invalid() {
		  throw Object.assign(new Error('PATCH_INVALID'), { code: 'PATCH_INVALID' })
		}

		function copy(value, seen = new Set()) {
		  if (value === null || typeof value === 'boolean' ||
		    typeof value === 'string' ||
		    (Number.isFinite(value) && !Object.is(value, -0))) return value
		  const array = Array.isArray(value);
		  if (seen.has(value) || !(array
		    ? Object.getPrototypeOf(value) === Array.prototype : plain(value))) {
		    invalid();
		  }
		  seen.add(value);
		  const keys = Reflect.ownKeys(value);
		  if (array && keys.length !== value.length + 1) invalid();
		  const result = array ? [] : {};
		  for (const key of keys) {
		    if (array && key === 'length') continue
		    const field = Object.getOwnPropertyDescriptor(value, key);
		    if (typeof key !== 'string' || !field.enumerable ||
		      !own(field, 'value') || (array && key !== String(result.length))) {
		      invalid();
		    }
		    const child = copy(field.value, seen);
		    if (array) result.push(child);
		    else Object.defineProperty(result, key, {
		      value: child, enumerable: true, configurable: true, writable: true,
		    });
		  }
		  seen.delete(value);
		  return result
		}

		function canonical(value) {
		  if (Array.isArray(value)) return `[${value.map(canonical).join(',')}]`
		  if (!plain(value)) return JSON.stringify(value)
		  const fields = Object.keys(value).sort().map(key =>
		    JSON.stringify(key) + ':' + canonical(value[key]));
		  return `{${fields.join(',')}}`
		}

		function object(value) {
		  return plain(value) && !Array.isArray(value)
		}

		function same(left, right) {
		  return canonical(left) === canonical(right)
		}

		function exact(value, fields) {
		  const keys = Object.keys(value).sort();
		  return keys.length === fields.length &&
		    keys.every((key, index) => key === fields[index])
		}

		function path(value, root = false) {
		  return Array.isArray(value) && (root || value.length > 0) &&
		    value.every(part => typeof part === 'string')
		}

		function splice(base, result) {
		  const before = Array.from(base);
		  const after = Array.from(result);
		  let start = 0;
		  const length = Math.min(before.length, after.length);
		  while (start < length && before[start] === after[start]) start++;
		  let suffix = 0;
		  while (suffix < before.length - start && suffix < after.length - start &&
		    before[before.length - suffix - 1] === after[after.length - suffix - 1]) {
		    suffix++;
		  }
		  return [before.slice(0, start).join('').length,
		    before.slice(start, before.length - suffix).join('').length,
		    after.slice(start, after.length - suffix).join('')]
		}

		function changes(base, result, path, ops) {
		  if (typeof base === 'string' && typeof result === 'string') {
		    if (base !== result) {
		      ops.push({ op: 'text', path, splice: splice(base, result) });
		    }
		    return
		  }
		  if (object(base) && object(result)) {
		    const keys = [...new Set([...Object.keys(base), ...Object.keys(result)])]
		      .sort();
		    for (const key of keys) {
		      const next = [...path, key];
		      if (!own(result, key)) ops.push({ op: 'delete', path: next });
		      else if (!own(base, key)) ops.push({ op: 'set', path: next,
		        value: result[key] });
		      else if (!same(base[key], result[key])) {
		        changes(base[key], result[key], next, ops);
		      }
		    }
		    return
		  }
		  ops.push({ op: 'set', path, value: result });
		}

		function rawOp(op, general) {
		  if (!object(op) || typeof op.op !== 'string') invalid();
		  if (op.op === 'text' && exact(op, ['op', 'path', 'splice']) &&
		    path(op.path, true) && Array.isArray(op.splice) && op.splice.length === 3 &&
		    Number.isSafeInteger(op.splice[0]) && Number.isSafeInteger(op.splice[1]) &&
		    op.splice[0] >= 0 && op.splice[1] >= 0 &&
		    typeof op.splice[2] === 'string') {
		    return
		  }
		  if (op.op === 'set' && exact(op, ['op', 'path', 'value']) &&
		    path(op.path, general)) return
		  if (op.op === 'delete' && exact(op, ['op', 'path']) && path(op.path)) return
		  invalid();
		}

		function parent(value, path) {
		  let result = value;
		  for (const part of path) {
		    if (!object(result) || !own(result, part)) invalid();
		    result = result[part];
		  }
		  return result
		}

		function target(value, path) {
		  if (!path.length) return value
		  const result = parent(value, path.slice(0, -1));
		  const key = path.at(-1);
		  if (!object(result) || !own(result, key)) invalid();
		  return result[key]
		}

		function set(value, path, next) {
		  const result = parent(value, path.slice(0, -1));
		  if (!object(result)) invalid();
		  Object.defineProperty(result, path.at(-1), {
		    configurable: true,
		    enumerable: true,
		    value: next,
		    writable: true,
		  });
		}

		function remove(value, path) {
		  const result = parent(value, path.slice(0, -1));
		  const key = path.at(-1);
		  if (!object(result) || !own(result, key)) invalid();
		  delete result[key];
		}

		function validate(patch, general) {
		  const checked = copy(patch);
		  if (!object(checked) || !exact(checked, ['ops', 'version']) ||
		    checked.version !== 1 || !Array.isArray(checked.ops) ||
		    (!general && !checked.ops.length)) invalid();
		  for (const op of checked.ops) rawOp(op, general);
		  if (checked.ops.some(op => !op.path.length) && checked.ops.length !== 1) {
		    invalid();
		  }
		  return checked
		}

		function execute(base, patch, general) {
		  try {
		    const output = copy(base);
		    const input = validate(patch, general);
		    for (const op of input.ops) {
		      if (op.op === 'text') {
		        const value = target(output, op.path);
		        const [start, length, insert] = op.splice;
		        if (typeof value !== 'string' || start > value.length ||
		          length > value.length - start) invalid();
		        const next = value.slice(0, start) + insert +
		          value.slice(start + length);
		        if (op.path.length) set(output, op.path, next);
		        else return next
		      } else if (op.op === 'set') {
		        if (!op.path.length) return copy(op.value)
		        set(output, op.path, copy(op.value));
		      } else remove(output, op.path);
		    }
		    return output
		  } catch {
		    invalid();
		  }
		}

		function diff(base, result) {
		  const before = copy(base);
		  const after = copy(result);
		  const ops = [];
		  if (!same(before, after)) changes(before, after, [], ops);
		  return { version: 1, ops }
		}

		function apply(base, patch, options = {}) {
		  if (own(options, 'expectedBase') &&
		    !same(copy(base), copy(options.expectedBase))) {
		    throw Object.assign(new Error('PATCH_CONFLICT'), { code: 'PATCH_CONFLICT' })
		  }
		  return execute(base, patch, true)
		}

		function reverse(base, patch) {
		  return diff(apply(base, patch), base)
		}

		// DBed's selective v1 grammar: only text or object roots, otherwise full value.
		function make(base, result) {
		  try {
		    const before = copy(base);
		    const after = copy(result);
		    if (before === null || after === null || same(before, after)) return null
		    if (!(typeof before === 'string' && typeof after === 'string') &&
		      !(object(before) && object(after))) return null
		    const ops = [];
		    changes(before, after, [], ops);
		    return { version: 1, ops }
		  } catch {
		    return null
		  }
		}

		function applyLegacy(base, patch) {
		  if (base === null) invalid();
		  return execute(base, patch, false)
		}

		mosdif$1 = { diff, apply, reverse, make, applyLegacy };
		return mosdif$1;
	}

	var mosdifExports = requireMosdif();
	var mosdif = /*@__PURE__*/getDefaultExportFromCjs(mosdifExports);

	return mosdif;

})();
