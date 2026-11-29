import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../_native/", import.meta.url));
const sources = [
  { name: "hardcaml", tag: "v0.17.1", commit: "cc2f35b00a16aa83da38957100b31b2f2cb4384c" },
  { name: "base_bigstring", tag: "v0.17.0", commit: "1b8fd2ed752e962d43d013d20fa2dcae0a07c95e" },
];
const git = (args, cwd) => execFileSync("git", args, {
  cwd, encoding: "utf8", timeout: 120_000, maxBuffer: 2 * 1024 * 1024,
}).trim();

export function replaceExactly(source, original, replacement) {
  if (source.split(original).length !== 2)
    throw new Error("Upstream source changed; review the compatibility patch");
  return source.replace(original, replacement);
}

export function patchBigstring(source) {
  return replaceExactly(source, "CAMLprim value bigstring_memmem(value v_haystack, value v_needle,",
    `#ifdef _WIN32
/* MinGW lacks memmem. Preserve the empty-needle and first-match semantics. */
static const char *windows_memmem(const char *haystack, size_t haystack_len,
                                  const char *needle, size_t needle_len)
{
  if (needle_len == 0) return haystack;
  if (needle_len > haystack_len) return NULL;
  for (size_t i = 0; i <= haystack_len - needle_len; ++i) {
    if (haystack[i] == needle[0] && memcmp(haystack + i, needle, needle_len) == 0)
      return haystack + i;
  }
  return NULL;
}
#define memmem windows_memmem
#endif

CAMLprim value bigstring_memmem(value v_haystack, value v_needle,`);
}

export function patchHardcamlDune(source) {
  return replaceExactly(source, `(bash "echo '()' > ocamlopt-flags")`,
    '(write-file ocamlopt-flags "()")');
}

export function patchHardcamlC(source) {
  return replaceExactly(source, "#if defined(__FreeBSD__)",
    "#if defined(_WIN32)\n#include <malloc.h>\n#elif defined(__FreeBSD__)");
}

function patchFile(dir, path, transform) {
  const target = join(dir, path);
  const before = readFileSync(target, "utf8").replace(/\r\n/g, "\n");
  writeFileSync(target, transform(before), "utf8");
}

function prepare() {
  // Refuse existing worktrees; never reset or overwrite a user's local changes.
  mkdirSync(root);
  for (const { name, tag, commit } of sources) {
    const target = join(root, name);
    git(["clone", "--depth", "1", "--branch", tag, "--",
      "https://github.com/janestreet/" + name + ".git", target], root);
    if (git(["rev-parse", "HEAD"], target) !== commit)
      throw new Error("Upstream tag does not match the reviewed commit: " + name);
    if (name === "hardcaml") {
      patchFile(target, "src/dune", patchHardcamlDune);
      patchFile(target, "src/bits_stubs.c", patchHardcamlC);
    } else {
      patchFile(target, "src/base_bigstring_stubs.c", patchBigstring);
    }
    git(["diff", "--check"], target);
    console.log(name + " " + commit + " compatibility sources prepared");
  }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1])) prepare();
