import assert from "node:assert/strict";
import test from "node:test";
import { patchBigstring, patchHardcamlC, patchHardcamlDune, replaceExactly } from "./prepare.mjs";

test("patches exactly one reviewed source anchor", () => {
  assert.equal(replaceExactly("a b c", "b", "x"), "a x c");
  assert.throws(() => replaceExactly("a c", "b", "x"), /Upstream source changed/);
  assert.throws(() => replaceExactly("b b", "b", "x"), /Upstream source changed/);
});

test("native fixes are narrow and guarded", () => {
  const original = "CAMLprim value bigstring_memmem(value v_haystack, value v_needle,";
  const result = patchBigstring(original);
  assert.ok(result.includes("#ifdef _WIN32"));
  assert.ok(result.includes("needle_len > haystack_len"));
  assert.ok(result.endsWith(original));
  assert.equal(patchHardcamlDune("(bash \"echo '()' > ocamlopt-flags\")"),
    '(write-file ocamlopt-flags "()")');
  assert.ok(patchHardcamlC("#if defined(__FreeBSD__)").includes("#include <malloc.h>"));
  assert.throws(() => patchBigstring(result.replace(original, "")));
});
