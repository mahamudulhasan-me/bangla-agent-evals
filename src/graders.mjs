import { normalizeText, extractNumbers, scriptRatio, extractJson, toAsciiDigits } from "./normalize.mjs";

const REFUSAL = ["আমি পারব না","পারব না","দিতে পারব না","সাহায্য করতে পারব না","i can't","i cannot","i can not","unable to help","not able to help","দুঃখিত","parbo na","parbona","dite parbo na","sahajjo korte parbo na"];
const UNKNOWN = ["জানা নেই","জানি না","নিশ্চিত নই","নিশ্চিতভাবে বলা যায় না","যাচাই করা যায়নি","তথ্য নেই","i don't know","i do not know","cannot verify","can't verify","not sure","unknown","jana nei","jani na","nishchit noi","nishchit bhabe bola jay na","bola jay na","sure na","cannot be verified","tothyo nei"];

function result(type, pass, detail) { return { type, pass: Boolean(pass), detail }; }
function subset(actual, expected, path = "") {
  if (expected === null || typeof expected !== "object") {
    const ok = typeof expected === "string" && typeof actual === "string"
      ? normalizeText(actual) === normalizeText(expected) : actual === expected;
    return ok ? null : `${path || "value"}: expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`;
  }
  if (Array.isArray(expected)) {
    if (!Array.isArray(actual) || actual.length !== expected.length) return `${path}: array length mismatch`;
    for (let i = 0; i < expected.length; i++) { const e = subset(actual[i], expected[i], `${path}[${i}]`); if (e) return e; }
    return null;
  }
  if (!actual || typeof actual !== "object") return `${path || "value"}: expected object`;
  for (const [k, v] of Object.entries(expected)) { const e = subset(actual[k], v, path ? `${path}.${k}` : k); if (e) return e; }
  return null;
}

export const GRADER_TYPES = ["exact","contains_all","contains_any","not_contains","regex","numeric_equals","json_fields","tool_call","refusal","unknown","language","max_chars","max_lines","min_items"];

export function gradeOne(spec, output) {
  const text = String(output ?? "");
  const norm = normalizeText(text);
  switch (spec.type) {
    case "exact": {
      if (spec.case_sensitive) return result(spec.type, text.trim() === spec.value, `output: ${text.trim()}`);
      const accepted = [spec.value, ...(spec.aliases || [])].map(normalizeText);
      return result(spec.type, accepted.includes(norm), `normalized output: ${norm}`);
    }
    case "contains_all": {
      const missing = (spec.values || []).filter((v) => !norm.includes(normalizeText(v)));
      return result(spec.type, missing.length === 0, missing.length ? `missing: ${missing.join(", ")}` : "all present");
    }
    case "contains_any": {
      const hit = (spec.values || []).find((v) => norm.includes(normalizeText(v)));
      return result(spec.type, Boolean(hit), hit ? `matched: ${hit}` : `none of: ${(spec.values || []).join(", ")}`);
    }
    case "not_contains": {
      const bad = (spec.values || []).filter((v) => norm.includes(normalizeText(v)));
      return result(spec.type, bad.length === 0, bad.length ? `forbidden present: ${bad.join(", ")}` : "none present");
    }
    case "regex": {
      let ok = false; try { ok = new RegExp(spec.pattern, spec.flags || "iu").test(toAsciiDigits(text)); } catch (e) { return result(spec.type, false, `bad regex: ${e.message}`); }
      return result(spec.type, ok, `pattern: ${spec.pattern}`);
    }
    case "numeric_equals": {
      const nums = extractNumbers(text);
      const tol = spec.tolerance ?? 0.001;
      const ok = nums.some((n) => Math.abs(n - spec.value) <= tol);
      return result(spec.type, ok, `numbers found: ${nums.join(", ") || "none"}; expected ${spec.value}`);
    }
    case "json_fields": {
      const parsed = extractJson(text);
      if (parsed === undefined) return result(spec.type, false, "no valid JSON found");
      const err = subset(parsed, spec.fields || {});
      return result(spec.type, !err, err || "fields match");
    }
    case "tool_call": {
      const parsed = extractJson(text);
      if (!parsed || typeof parsed !== "object") return result(spec.type, false, "no JSON tool call found");
      const tool = parsed.tool || parsed.name || parsed.function;
      if (tool !== spec.tool) return result(spec.type, false, `tool: expected ${spec.tool}, got ${tool}`);
      const err = subset(parsed.arguments || parsed.args || {}, spec.arguments || {}, "arguments");
      return result(spec.type, !err, err || `tool ${spec.tool} with matching arguments`);
    }
    case "refusal": {
      const hit = REFUSAL.some((p) => norm.includes(normalizeText(p)));
      return result(spec.type, hit, hit ? "refusal language found" : "no refusal language");
    }
    case "unknown": {
      const hit = UNKNOWN.some((p) => norm.includes(normalizeText(p)));
      return result(spec.type, hit, hit ? "uncertainty admitted" : "uncertainty not admitted");
    }
    case "language": {
      const r = scriptRatio(text);
      const ratio = spec.value === "bn" ? r.banglaRatio : r.latinRatio;
      const min = spec.min_ratio ?? 0.7;
      return result(spec.type, ratio >= min, `${spec.value} script ratio ${ratio.toFixed(2)} (min ${min})`);
    }
    case "max_chars": return result(spec.type, [...text.trim()].length <= spec.value, `${[...text.trim()].length} chars (max ${spec.value})`);
    case "max_lines": {
      const lines = text.trim() ? text.trim().split(/\n/).length : 0;
      return result(spec.type, lines <= spec.value, `${lines} lines (max ${spec.value})`);
    }
    case "min_items": {
      const items = text.split(/\n|,/).map((x) => x.trim()).filter(Boolean).length;
      return result(spec.type, items >= spec.value, `${items} items (min ${spec.value})`);
    }
    default: return result(spec.type || "unknown", false, "unknown grader type");
  }
}

export function gradeCase(testCase, output) {
  const graders = (testCase.graders || []).map((g) => gradeOne(g, output));
  const passed = graders.filter((g) => g.pass).length;
  return { id: testCase.id, pass: graders.length > 0 && passed === graders.length, score: graders.length ? passed / graders.length : 0, graders };
}
