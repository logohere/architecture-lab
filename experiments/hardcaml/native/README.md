# Native Windows Hardcaml compatibility experiment

This is an opt-in build of the minimum released Hardcaml dependency closure needed by the arithmetic-leaf experiment. It uses native x64 OCaml 5.3.0 / MinGW (not WSL, Docker or OxCaml). The full upstream package dependency graph is retained; no unsupported libraries are silently removed. Only Hardcaml and base_bigstring are patched. Nothing is vendored into the repository.

The public opam metadata for hardcaml v0.17.1 and base_bigstring v0.17.0 excludes Windows. Their exact tagged source manifests do not. The source preparation script checks both immutable commits, applies narrow compatibility fixes, retains upstream MIT licenses, and refuses existing source directories. Changes:
- base_bigstring: Windows-only missing memmem implementation, with empty-needle and bounds semantics (see [upstream issue #6](https://github.com/janestreet/base_bigstring/issues/6)).
- Hardcaml: portable Dune write-file rule and Windows malloc.h for alloca. MinGW x64 is required for the existing 128-bit C arithmetic. MSVC is not evaluated.

Install [native opam](https://ocaml.org/docs/ocaml-on-windows) 2.2 or newer with its default MinGW toolchain, native Icarus Verilog, Git and Node.js 24. Open a PowerShell terminal from the repository root. Use a new dedicated switch:

```powershell
opam switch create architecture-lab-native 5.3.0 --yes
node experiments/hardcaml/native/prepare.mjs
opam pin add --switch=architecture-lab-native --no-action --yes --kind=path base_bigstring.v0.17.0 ./experiments/hardcaml/_native/base_bigstring
opam pin add --switch=architecture-lab-native --no-action --yes --kind=path hardcaml.v0.17.1 ./experiments/hardcaml/_native/hardcaml
opam install --switch=architecture-lab-native --yes hardcaml.v0.17.1
opam exec --switch=architecture-lab-native -- ocamlc -config-var os_type
opam exec --switch=architecture-lab-native -- node experiments/hardcaml/check.mjs
```

The compiler must report Win32. The CI job checks this and runs the same deterministic 17,908-vector generated-Verilog simulation as the Linux experiment. The source versions are pinned, but transitive dependencies are not yet locked. Keep build failures and resolved dependency versions as evidence; don't claim native support until the Windows job passes. The target is architecture-lab's existing generator, not a general-purpose Windows distribution or a performance improvement.
