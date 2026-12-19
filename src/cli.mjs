#!/usr/bin/env node
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { loadCases, loadOutputs } from "./dataset.mjs";
import { runEval } from "./run.mjs";
import { markdownReport, htmlReport } from "./report.mjs";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const args = process.argv.slice(2);
const cmd = args[0] || "help";
function opt(name, fallback) { const i = args.indexOf(`--${name}`); return i >= 0 ? args[i + 1] : fallback; }
const casesPath = resolve(opt("cases", join(root, "data/cases.jsonl")));

try {
  if (cmd === "validate") {
    const cases = loadCases(casesPath);
    const by = {}; cases.forEach((c) => { by[c.category] = (by[c.category] || 0) + 1; });
    console.log(`OK: ${cases.length} cases`, by);
  } else if (cmd === "prompts") {
    const cases = loadCases(casesPath);
    for (const c of cases) console.log(JSON.stringify({ id: c.id, prompt: c.prompt }));
  } else if (cmd === "run" || cmd === "demo") {
    const outputsPath = resolve(cmd === "demo" ? join(root, "examples/sample-outputs.jsonl") : opt("outputs", ""));
    if (cmd === "run" && !opt("outputs")) throw new Error("usage: bangla-evals run --outputs outputs.jsonl [--model name] [--out report-dir]");
    const run = runEval(loadCases(casesPath), loadOutputs(outputsPath), { model: opt("model", cmd === "demo" ? "sample-outputs (demo)" : "unknown") });
    const outDir = resolve(opt("out", join(root, "report")));
    mkdirSync(outDir, { recursive: true });
    writeFileSync(join(outDir, "report.md"), markdownReport(run));
    writeFileSync(join(outDir, "report.html"), htmlReport(run));
    writeFileSync(join(outDir, "results.json"), JSON.stringify(run, null, 2));
    console.log(`Passed ${run.meta.passed}/${run.meta.total} (${(run.meta.rate * 100).toFixed(1)}%)`);
    console.log(`Report: ${join(outDir, "report.md")}`);
    if (args.includes("--fail-under")) {
      const threshold = Number(opt("fail-under"));
      if (run.meta.rate < threshold) { console.error(`Below threshold ${threshold}`); process.exit(2); }
    }
  } else {
    console.log(`bangla-evals — deterministic Bangla/Banglish agent evaluation, no API key

Usage:
  bangla-evals validate [--cases data/cases.jsonl]
  bangla-evals prompts > prompts.jsonl        # feed these to any model/agent
  bangla-evals run --outputs outputs.jsonl --model "my-model" --out report
  bangla-evals demo                           # grade bundled sample outputs

Outputs file: JSONL rows {"id": "case-id", "output": "model answer"} (or a JSON array).`);
  }
} catch (e) { console.error(`Error: ${e.message}`); process.exit(1); }
