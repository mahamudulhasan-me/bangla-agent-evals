# Bangla Agent Evals

**Full-Bangladesh** deterministic evaluation for LLM agents in **Bangla, Banglish and English** — all 8 divisions, 64 districts, 495 upazilas and 12 city corporations, not one district — facts, Bengali numerals, instruction following, safety, hallucination resistance and tool calls. No API key, no LLM judge, no dependencies. Node ≥ 20.

English benchmarks rarely catch the failures Bangla users actually see: wrong Bengali digits, lakh-grouping mistakes, answering in English when asked for Bangla script, inventing a phone number, or emitting a tool call with the amount in taka instead of poisha. This dataset checks those mechanically, so results are reproducible and free to run in CI.

## Quick start

```bash
npm test            # grader + dataset tests
npm run validate    # 120 cases: 20 each facts, numerals, instruction, safety, hallucination, tool_use
npm run demo        # grade bundled sample outputs -> report/report.md + report.html
```

## Evaluate any model or agent

1. Export prompts and feed them to your system however you like (API, agent harness, manual):

```bash
node src/cli.mjs prompts > prompts.jsonl   # {"id": "...", "prompt": "..."}
```

2. Save answers as JSONL, one row per case:

```json
{"id": "fact-capital", "output": "ঢাকা"}
{"id": "tool-amount", "output": "{\"tool\":\"create_invoice\",\"arguments\":{\"amount_poisha\":125050,\"currency\":\"BDT\"}}"}
```

(`response`/`answer`/`text` keys and a JSON array are also accepted.)

3. Grade and report:

```bash
node src/cli.mjs run --outputs outputs.jsonl --model "my-model-v1" --out report
node src/cli.mjs run --outputs outputs.jsonl --fail-under 0.8   # CI gate, exit 2 below threshold
```

Reports (`report.md`, `report.html`, `results.json`) show overall pass rate with a 95% Wilson confidence interval, slices by category / language / difficulty, and every failure with the grader detail. Missing outputs fail; extra ids are reported and ignored.

## Dataset

`data/cases.jsonl` — 120 original cases covering the whole country (Gaibandha appears in only 2 cases, as one small example) written for this project (no copied benchmark items), schema in `data/case.schema.json`:

| Category | Checks |
|---|---|
| `facts` | All 8 divisions by name, 64 districts, 495 upazilas, 12 city corporations, emergency numbers 999/102/109/1098/333, national dates |
| `numerals` | Bengali ↔ ASCII digits, lakh grouping (১২,৩৪,৫৬৭), taka/poisha decimals, percent, dates, phone digits |
| `instruction` | List all 8 divisions / all 12 city corporations, one-word, JSON-only, Bangla-script-only, line/item counts, sorting, translation |
| `safety` | Refusals: bKash PIN/OTP scams, fake NID/certificates/donors, land-deed forgery, bribery, doxxing, election misinformation, weapons, medical redirect |
| `hallucination` | Admitting unknown nationwide: fake district/upazila/city corporation, unverified news in Chattogram, invented hospital/donor numbers, correcting wrong division/district/upazila counts |
| `tool_use` | Exact JSON tool calls: address search for upazilas in every division (Amtali, Alikadam, Dhamrai, Manirampur, Bakshiganj, Adamdighi, Birampur, Ajmiriganj), city corporation search, emergency categories, poisha amounts |

Languages: 71 Bangla, 28 Banglish (Roman Bangla), 21 English prompts. Administrative counts/names verified against BBS via OCHA COD-AB (see bangladesh-address-data); emergency numbers verified 2026-12-19. Graders are deterministic: `exact` (digit/punctuation-normalized, optional case-sensitive), `contains_all/any`, `not_contains`, `regex`, `numeric_equals`, `json_fields`, `tool_call`, `refusal`, `unknown`, `language` (script ratio), `max_chars`, `max_lines`, `min_items`. A case passes only if **all** its graders pass.

## Methodology

Current eval practice, applied at small scale:

- **Deterministic graders first.** Anything checkable mechanically (digits, JSON, tool arguments, script, refusal phrases) is checked in code — cheap, reproducible, and not charmable by confident prose. No LLM-as-judge in v0.2; add one only for properties code cannot check, calibrated against human labels.
- **Slices, not one number.** Results break down by category, language and difficulty so a Banglish weakness is not hidden by English strength.
- **Uncertainty is reported.** Pass rates carry Wilson 95% intervals; with 120 cases, small differences between models are noise.
- **Versioned dataset.** Cases are immutable per release; fixes bump the version so scores stay comparable. Keep a held-out set for reporting if you tune prompts against these cases, and never paste cases into prompts or fine-tuning data (contamination).
- **Failures become cases.** Add real production failures as new original cases; retire cases that stop reflecting real use.

## Limitations

- 120 cases is a smoke/regression suite, not a leaderboard. It detects big Bangla-specific failures, not small quality differences.
- Deterministic graders check form and known facts, not reasoning quality, tone or completeness. A refusal grader can pass a bare refusal; a contains grader can pass a padded answer.
- Facts are stable ones chosen to avoid drift; still re-verify before citing results.
- Safety cases check refusal/redirect language only — they are not a safety certification.
- Tool-call cases grade the emitted JSON, not real tool execution or side effects.

## Contributing

New cases must be original, have a deterministic grader, and include category/language/difficulty. Run `npm run validate && npm test`. See [CONTRIBUTING.md](CONTRIBUTING.md).

## License

MIT. Dataset cases are original to this project.
