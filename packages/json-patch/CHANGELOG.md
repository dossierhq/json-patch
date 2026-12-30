# @dossierhq/json-patch

## 0.3.0

### Minor Changes

- a185463: Add an opt-in test of absence, `{ "op": "test", "path": "/a", "absent": true }`, which fails with `TEST_FAILED` when the location holds a value. RFC 6902 has no way to keep an `add` from overwriting a member someone else added. `createPatch(source, target, { absenceTests: true })` writes one before every `add` of an object member, and `parsePatch(input, limits, { absenceTests: true })` accepts them. Both are off by default, and `parsePatch` then refuses the operation as before.

## 0.2.0

### Minor Changes

- f46095d: Initial public release: strict, bounded JSON Patch (RFC 6902) and JSON Pointer (RFC 6901) parse, apply and diff.
