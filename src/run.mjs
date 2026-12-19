import { gradeCase } from "./graders.mjs";

export function wilson(passed, total, z = 1.96) {
  if (!total) return [0, 0];
  const p = passed / total, d = 1 + (z * z) / total;
  const centre = (p + (z * z) / (2 * total)) / d;
  const margin = (z * Math.sqrt((p * (1 - p) + (z * z) / (4 * total)) / total)) / d;
  return [Math.max(0, centre - margin), Math.min(1, centre + margin)];
}
function slice(rows, key) {
  const groups = {};
  for (const r of rows) {
    const k = r[key];
    groups[k] ||= { total: 0, passed: 0 };
    groups[k].total++; if (r.pass) groups[k].passed++;
  }
  for (const g of Object.values(groups)) { g.rate = g.passed / g.total; g.ci95 = wilson(g.passed, g.total); }
  return groups;
}
export function runEval(cases, outputs, meta = {}) {
  const results = cases.map((c) => {
    const has = outputs.has(c.id);
    const graded = has ? gradeCase(c, outputs.get(c.id)) : { id: c.id, pass: false, score: 0, graders: [{ type: "missing", pass: false, detail: "no output for this case" }] };
    return { ...graded, category: c.category, language: c.language, difficulty: c.difficulty, prompt: c.prompt, output: has ? outputs.get(c.id) : null };
  });
  const passed = results.filter((r) => r.pass).length;
  const extra = [...outputs.keys()].filter((id) => !cases.some((c) => c.id === id));
  return {
    meta: { dataset_version: meta.dataset_version || "0.2.0", model: meta.model || "unknown", generated_at: new Date().toISOString(), total: results.length, passed, rate: results.length ? passed / results.length : 0, ci95: wilson(passed, results.length), mean_grader_score: results.reduce((a, r) => a + r.score, 0) / (results.length || 1), extra_output_ids: extra },
    slices: { category: slice(results, "category"), language: slice(results, "language"), difficulty: slice(results, "difficulty") },
    results,
  };
}
