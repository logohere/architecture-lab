import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const cwd = fileURLToPath(new URL(".", import.meta.url));
const run = (cmd, args) => execFileSync(cmd, args, {
  cwd, encoding: "utf8", timeout: 120_000, maxBuffer: 1024 * 1024,
});
const dir = mkdtempSync(join(tmpdir(), "architecture-lab-hardcaml-"));
try {
  for (const bits of [4, 32]) {
    const mask = (1n << BigInt(bits)) - 1n;
    const rows = [];
    const add = (op, a, b, literal) => {
      const result = [literal, a + b, a * b, 0n][op] & mask;
      rows.push([op, ...[a, b, literal, result].map((v) => v.toString(16))].join(" "));
    };
    const values = bits === 4
      ? Array.from({ length: 16 }, (_, i) => BigInt(i))
      : [0n, 1n, 2n, 0x80000000n, mask];
    for (let op = 0; op < 4; op++)
      for (const a of values)
        for (const b of values)
          for (const literal of values) add(op, a, b, literal);
    if (bits === 32) {
      let seed = 0x12345678n;
      const next = () => {
        seed = (seed ^ (seed << 13n)) & mask;
        seed ^= seed >> 17n;
        seed = (seed ^ (seed << 5n)) & mask;
        return seed;
      };
      for (let i = 0; i < 1024; i++) add(i % 4, next(), next(), next());
    }
    const generate = () => run("dune", ["exec", "--", "./generate.exe", String(bits)]);
    const verilog = generate();
    if (!verilog.includes("module arithmetic_leaf") || verilog !== generate())
      throw new Error("missing or non-deterministic Verilog");
    const generated = join(dir, "leaf.v");
    const vectors = join(dir, "vectors.txt");
    const binary = join(dir, "leaf.vvp");
    writeFileSync(generated, verilog);
    writeFileSync(vectors, rows.length + "\n" + rows.join("\n") + "\n");
    run("iverilog", ["-g2012", "-s", "leaf_tb", "-Pleaf_tb.WIDTH=" + bits,
      "-o", binary, generated, "leaf_tb.sv"]);
    const log = run("vvp", [binary, "+vectors=" + vectors]);
    const expected = "PASS width=" + bits + " vectors=" + rows.length;
    if (!log.split(/\r?\n/).includes(expected)) throw new Error("missing simulation result");
    console.log(expected + " rtl_sha256=" + createHash("sha256").update(verilog).digest("hex"));
  }
} finally {
  rmSync(dir, { recursive: true, force: true });
}
