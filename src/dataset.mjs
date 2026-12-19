import { readFileSync } from "node:fs";
import { GRADER_TYPES } from "./graders.mjs";

export const CATEGORIES = ["facts","numerals","instruction","safety","hallucination","tool_use"];
export function parseJsonl(text, label = "input") {
  const rows = [];
  text.split(/\n/).forEach((line, i) => {
    if (!line.trim()) return;
    try { rows.push(JSON.parse(line)); } catch (e) { throw new Error(`${label} line ${i + 1}: invalid JSON (${e.message})`); }
  });
  return rows;
}
export function validateCases(cases) {
  const errors = []; const ids = new Set();
  cases.forEach((c, i) => {
    const at = `case ${i + 1}${c?.id ? ` (${c.id})` : ""}`;
    if (!c || typeof c !== "object") { errors.push(`${at}: not an object`); return; }
    if (!/^[a-z0-9][a-z0-9-]*$/.test(c.id || "")) errors.push(`${at}: id must be kebab-case`);
    if (ids.has(c.id)) errors.push(`${at}: duplicate id`); ids.add(c.id);
    if (!CATEGORIES.includes(c.category)) errors.push(`${at}: category must be one of ${CATEGORIES.join(", ")}`);
    if (!["bn","banglish","en"].includes(c.language)) errors.push(`${at}: language must be bn, banglish or en`);
    if (!["easy","medium","hard"].includes(c.difficulty)) errors.push(`${at}: difficulty must be easy, medium or hard`);
    if (!c.prompt || typeof c.prompt !== "string") errors.push(`${at}: prompt required`);
    if (!Array.isArray(c.graders) || c.graders.length === 0) errors.push(`${at}: at least one grader required`);
    (c.graders || []).forEach((g) => { if (!GRADER_TYPES.includes(g.type)) errors.push(`${at}: unknown grader ${g.type}`); });
    if (c.source !== "original") errors.push(`${at}: source must be "original"`);
  });
  return errors;
}
export function loadCases(path) {
  const cases = parseJsonl(readFileSync(path, "utf8"), path);
  const errors = validateCases(cases);
  if (errors.length) throw new Error(errors.join("\n"));
  return cases;
}
export function loadOutputs(path) {
  const text = readFileSync(path, "utf8").trim();
  let rows;
  if (text.startsWith("[")) rows = JSON.parse(text);
  else rows = parseJsonl(text, path);
  const map = new Map();
  for (const r of rows) {
    const id = r.id || r.case_id;
    const output = r.output ?? r.response ?? r.answer ?? r.text;
    if (!id || output === undefined) throw new Error(`output row needs id and output/response: ${JSON.stringify(r).slice(0, 120)}`);
    if (map.has(id)) throw new Error(`duplicate output for ${id}`);
    map.set(id, typeof output === "string" ? output : JSON.stringify(output));
  }
  return map;
}
