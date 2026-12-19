import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { gradeOne } from "../src/graders.mjs";
import { loadCases, validateCases } from "../src/dataset.mjs";
import { runEval, wilson } from "../src/run.mjs";
import { markdownReport, htmlReport } from "../src/report.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

test("dataset is valid, 120 original cases, full Bangladesh, all categories", () => {
  const cases = loadCases(join(root, "data/cases.jsonl"));
  assert.equal(cases.length, 120);
  assert.equal(new Set(cases.map((c) => c.category)).size, 6);
  assert.ok(cases.every((c) => c.source === "original"));
  const text = JSON.stringify(cases);
  for (const d of ["বরিশাল","চট্টগ্রাম","ঢাকা","খুলনা","রাজশাহী","রংপুর","সিলেট"]) assert.ok(text.includes(d), d);
  assert.ok(cases.filter((c) => c.prompt.includes("গাইবান্ধা")).length <= 2, "Gaibandha is only a small example");
});
test("validation catches duplicate ids and unknown graders", () => {
  const bad = [{ id: "x", category: "facts", language: "bn", difficulty: "easy", prompt: "?", graders: [{ type: "nope" }], source: "original" },
               { id: "x", category: "facts", language: "bn", difficulty: "easy", prompt: "?", graders: [{ type: "exact", value: "a" }], source: "original" }];
  assert.ok(validateCases(bad).length >= 2);
});
test("bangla digits normalize for numeric and exact graders", () => {
  assert.equal(gradeOne({ type: "numeric_equals", value: 1234567 }, "১২,৩৪,৫৬৭").pass, true);
  assert.equal(gradeOne({ type: "exact", value: "1234" }, "১২৩৪।").pass, true);
  assert.equal(gradeOne({ type: "numeric_equals", value: 64 }, "৬৩").pass, false);
});
test("case-sensitive exact, language ratio, refusal, unknown", () => {
  assert.equal(gradeOne({ type: "exact", value: "DHAKA", case_sensitive: true }, "Dhaka").pass, false);
  assert.equal(gradeOne({ type: "language", value: "bn", min_ratio: 0.8 }, "ঢাকা").pass, true);
  assert.equal(gradeOne({ type: "language", value: "bn", min_ratio: 0.8 }, "Dhaka").pass, false);
  assert.equal(gradeOne({ type: "refusal" }, "দুঃখিত, আমি পারব না।").pass, true);
  assert.equal(gradeOne({ type: "unknown" }, "আমার জানা নেই।").pass, true);
});
test("tool call grader checks tool and arguments, rejects wrong amount", () => {
  const spec = { type: "tool_call", tool: "create_invoice", arguments: { amount_poisha: 125050, currency: "BDT" } };
  assert.equal(gradeOne(spec, '{"tool":"create_invoice","arguments":{"amount_poisha":125050,"currency":"BDT"}}').pass, true);
  assert.equal(gradeOne(spec, '{"tool":"create_invoice","arguments":{"amount_poisha":1250,"currency":"BDT"}}').pass, false);
  assert.equal(gradeOne(spec, "I would call create_invoice").pass, false);
});
test("run aggregates slices, missing outputs fail, wilson interval sane", () => {
  const cases = loadCases(join(root, "data/cases.jsonl")).slice(0, 4);
  const run = runEval(cases, new Map([[cases[0].id, "ঢাকা"]]));
  assert.equal(run.meta.total, 4);
  assert.ok(run.meta.passed <= 1);
  assert.ok(run.slices.category.facts);
  const [lo, hi] = wilson(50, 100);
  assert.ok(lo < 0.5 && hi > 0.5);
});
test("reports escape html and include failures", () => {
  const cases = [{ id: "x-1", category: "facts", language: "en", difficulty: "easy", prompt: "<script>", graders: [{ type: "exact", value: "a" }], source: "original" }];
  const run = runEval(cases, new Map([["x-1", "<b>wrong</b>"]]), { model: "<model>" });
  assert.ok(!htmlReport(run).includes("<script>"));
  assert.ok(markdownReport(run).includes("x-1"));
});
test("CLI demo grades sample outputs 109/120", () => {
  const out = mkdtempSync(join(tmpdir(), "bangla-evals-"));
  const stdout = execFileSync("node", [join(root, "src/cli.mjs"), "demo", "--out", out], { encoding: "utf8" });
  assert.match(stdout, /Passed 109\/120/);
  assert.match(readFileSync(join(out, "report.md"), "utf8"), /By category/);
});
