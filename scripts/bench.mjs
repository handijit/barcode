import { existsSync } from "node:fs";
import { cpus } from "node:os";
import { performance } from "node:perf_hooks";

// The published artefact is what consumers run, so that is what gets measured, not the source.
const BUILD_URL = new URL("../build/index.mjs", import.meta.url);
if (!existsSync(BUILD_URL)) {
  console.error('bench: build/index.mjs is missing; run "npm run build" first');
  process.exit(1);
}

const { code128Svg, encodeCode128 } = await import(BUILD_URL.href);

const WARMUP_ROUNDS = 3;

const TRACKING = "HI345678";
const MIXED = "ORD-2026-11-27/000123456789-tr";
const DIGITS_100 = "1234567890".repeat(10);
const CONTROL = "\tab\ncd\r0123456789";

const scenarios = [
  [
    "encodeCode128: 8-char tracking number",
    200_000,
    () => encodeCode128(TRACKING),
  ],
  ["encodeCode128: 30-char mixed text", 100_000, () => encodeCode128(MIXED)],
  ["encodeCode128: 100 digits", 50_000, () => encodeCode128(DIGITS_100)],
  [
    "encodeCode128: control characters + digits",
    100_000,
    () => encodeCode128(CONTROL),
  ],
  [
    "code128Svg: 8-char tracking number (px)",
    100_000,
    () => code128Svg(TRACKING),
  ],
  [
    "code128Svg: 30-char mixed text (mm)",
    50_000,
    () => code128Svg(MIXED, { unit: "mm", title: "Order" }),
  ],
];

const measure = (run, iterations) => {
  // Warm-up rounds let the JIT tier the function up before anything is timed.
  for (let round = 0; round < WARMUP_ROUNDS; round++) {
    for (let i = 0; i < iterations; i++) run();
  }
  const startedAt = performance.now();
  for (let i = 0; i < iterations; i++) run();
  return performance.now() - startedAt;
};

console.log(
  `Node ${process.version} · ${cpus()[0]?.model ?? "unknown CPU"} · ${process.platform}/${process.arch}\n`
);
console.log("| Scenario | Iterations | Total (ms) | µs/op |");
console.log("| --- | ---: | ---: | ---: |");
for (const [name, iterations, run] of scenarios) {
  const totalMs = measure(run, iterations);
  const microsPerOp = (totalMs * 1_000) / iterations;
  console.log(
    `| ${name} | ${iterations.toLocaleString("en-US")} | ${totalMs.toFixed(1)} | ${microsPerOp.toFixed(3)} |`
  );
}
