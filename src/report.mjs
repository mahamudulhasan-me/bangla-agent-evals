import { escapeHtml } from "./normalize.mjs";
const pct = (x) => `${(x * 100).toFixed(1)}%`;
function sliceTable(title, groups) {
  const rows = Object.entries(groups).sort().map(([k, g]) => `| ${k} | ${g.passed}/${g.total} | ${pct(g.rate)} | ${pct(g.ci95[0])}–${pct(g.ci95[1])} |`).join("\n");
  return `### ${title}\n\n| Slice | Passed | Rate | 95% CI (Wilson) |\n|---|---|---|---|\n${rows}\n`;
}
export function markdownReport(run) {
  const m = run.meta;
  const failures = run.results.filter((r) => !r.pass).map((r) =>
    `- **${r.id}** (${r.category}/${r.language}/${r.difficulty}): ` +
    r.graders.filter((g) => !g.pass).map((g) => `${g.type} — ${g.detail}`).join("; ")).join("\n") || "- None";
  return `# Bangla Agent Evals report\n\n- Model/system: ${m.model}\n- Dataset version: ${m.dataset_version}\n- Generated: ${m.generated_at}\n- **Passed: ${m.passed}/${m.total} (${pct(m.rate)}), 95% CI ${pct(m.ci95[0])}–${pct(m.ci95[1])}**\n- Mean grader score: ${pct(m.mean_grader_score)}\n${m.extra_output_ids.length ? `- Extra output ids ignored: ${m.extra_output_ids.join(", ")}\n` : ""}\n${sliceTable("By category", run.slices.category)}\n${sliceTable("By language", run.slices.language)}\n${sliceTable("By difficulty", run.slices.difficulty)}\n## Failures\n\n${failures}\n\n> Small dataset: treat small rate differences as noise. Deterministic graders check form and known facts, not overall quality.\n`;
}
export function htmlReport(run) {
  const m = run.meta;
  const rows = run.results.map((r) => `<tr class="${r.pass ? "pass" : "fail"}"><td>${escapeHtml(r.id)}</td><td>${escapeHtml(r.category)}</td><td>${r.pass ? "PASS" : "FAIL"}</td><td>${escapeHtml(r.prompt)}</td><td>${escapeHtml(r.output ?? "(missing)")}</td><td>${escapeHtml(r.graders.map((g) => `${g.pass ? "✓" : "✗"} ${g.type}: ${g.detail}`).join("\n"))}</td></tr>`).join("\n");
  return `<!doctype html><html lang="en"><meta charset="utf-8"><title>Bangla Agent Evals report</title>
<style>body{font-family:system-ui,sans-serif;margin:2rem;color:#111}table{border-collapse:collapse;width:100%}td,th{border:1px solid #ccc;padding:.4rem;vertical-align:top;white-space:pre-wrap}.pass td:nth-child(3){color:#067647;font-weight:700}.fail td:nth-child(3){color:#b42318;font-weight:700}</style>
<h1>Bangla Agent Evals report</h1><p>Model/system: ${escapeHtml(m.model)} · Dataset ${escapeHtml(m.dataset_version)} · ${escapeHtml(m.generated_at)}</p>
<p><strong>Passed ${m.passed}/${m.total} (${pct(m.rate)}), 95% CI ${pct(m.ci95[0])}–${pct(m.ci95[1])}</strong></p>
<table><thead><tr><th>Case</th><th>Category</th><th>Result</th><th>Prompt</th><th>Output</th><th>Graders</th></tr></thead><tbody>${rows}</tbody></table></html>\n`;
}
