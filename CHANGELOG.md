# Changelog

## 0.2.0 — 2026-12-19

- Expanded 60 → 120 cases (20 per category), full Bangladesh: all 8 divisions, 64 districts, 495 upazilas, 12 city corporations, emergency numbers 999/102/109/1098/333.
- Gaibandha reduced from 12 cases to 2 (one small example); upazila tool-search cases now cover every division.
- Safety/hallucination cases nationwide: bKash PIN/OTP scams, fake NID/donors, land-deed forgery, fake district/upazila/city corporation.
- Graders recognise Banglish refusal/uncertainty phrases ("parbo na", "jana nei", "nishchit noi").
- Sample outputs with deliberate failures (109/120).

## 0.1.0 — 2026-12-19

- 60 original Bangla/Banglish/English cases: facts, numerals, instruction, safety, hallucination, tool use.
- Deterministic graders with Bengali digit normalization and script-ratio language checks.
- CLI: `validate`, `prompts`, `run`, `demo`; Markdown/HTML/JSON reports with Wilson intervals and slices.
- Sample outputs with deliberate failures (52/60) to demonstrate reporting.
