const BN_DIGITS = "০১২৩৪৫৬৭৮৯";
export function toAsciiDigits(s) {
  return String(s ?? "").replace(/[০-৯]/g, (d) => String(BN_DIGITS.indexOf(d)));
}
export function normalizeText(s) {
  return toAsciiDigits(s)
    .normalize("NFC")
    .toLowerCase()
    .replace(/[।,;:!?'"“”‘’()\[\]{}<>|/\\@#$%^&*_+=~`]/g, " ")
    .replace(/-/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}
export function extractNumbers(s) {
  const text = toAsciiDigits(s).replace(/(\d),(?=\d)/g, "$1");
  const matches = text.match(/-?\d+(?:\.\d+)?/g) || [];
  return matches.map(Number).filter(Number.isFinite);
}
export function scriptRatio(s) {
  const text = String(s ?? "");
  const bangla = (text.match(/[\u0980-\u09FF]/g) || []).length;
  const latin = (text.match(/[A-Za-z]/g) || []).length;
  const total = bangla + latin;
  return { bangla, latin, banglaRatio: total ? bangla / total : 0, latinRatio: total ? latin / total : 0 };
}
export function extractJson(s) {
  const text = String(s ?? "").trim().replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "");
  try { return JSON.parse(text); } catch {}
  const start = text.search(/[\[{]/);
  if (start < 0) return undefined;
  for (let end = text.length; end > start; end--) {
    try { return JSON.parse(text.slice(start, end)); } catch {}
  }
  return undefined;
}
export function escapeHtml(s) {
  return String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}
