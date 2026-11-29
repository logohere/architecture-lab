# Hardcaml datapath feasibility

This optional experiment generates a combinational leaf for the existing arithmetic operations: opcode 0 literal, 1 wrapping addition, 2 wrapping multiplication, 3 zero. It does not implement graph ownership, streaming handshakes, reset or transaction scheduling. No baseline RTL, Rust dependency or required verification changes.

The initial generator uses released MIT-licensed Hardcaml v0.17.1. Its opam package requires OCaml 5.3 or later and excludes native Windows; use Linux, WSL or macOS on a supported architecture. Use a separate opam switch and install Icarus Verilog and Node.js (22.12 or later). From an existing opam installation:

```sh
opam switch create architecture-lab-hardcaml 5.3.0
opam install --switch=architecture-lab-hardcaml hardcaml.v0.17.1
opam exec --switch=architecture-lab-hardcaml -- node experiments/hardcaml/check.mjs
```

The checker generates Verilog twice per width, tests byte-for-byte determinism within the same toolchain, and compares generated RTL against independent BigInt results. Four-bit testing is exhaustive (16,384 input combinations). The 32-bit test uses 500 directed and 1,024 deterministic sampled inputs, including overflow. It prints tested counts and generated RTL digests. The opam dependency resolution is not a lockfile; retain the resolved package versions and compiler identity before any reproducibility claim across environments.

An optional [native Windows compatibility experiment](native/README.md) uses the same arithmetic checks and a separate switch. Windows support is not established until its own job passes.

This is only generator feasibility. Before promoting a generator, prove full streaming behavior and compare the same routed target, constraints, I/O and workload envelope. No candidate search, performance ranking or board programming is part of this experiment.

References:
- [Hardcaml released package and platform constraints](https://opam.ocaml.org/packages/hardcaml/hardcaml.v0.17.1/)
- [RTL generation documentation](https://docs.hardcaml.org/hardcaml-docs/designing-circuits/rtl_generation/)
- [2025 Advent of FPGA results, February 2026](https://blog.janestreet.com/advent-of-fpga-challenge-2025-results/)
