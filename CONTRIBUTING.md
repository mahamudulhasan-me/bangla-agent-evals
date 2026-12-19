# Contributing

- Cases must be **original** — do not copy items from existing benchmarks.
- Every case needs at least one deterministic grader; if it needs a judge model to grade, it does not belong here yet.
- Facts must be stable and verifiable; avoid numbers that drift (population, prices, office holders).
- Safety cases must not include instructions that would themselves be harmful to publish.
- Add the case to `data/cases.jsonl`, then run `npm run validate && npm test`.
- Dataset changes bump the version in `package.json` and `CHANGELOG.md`.
