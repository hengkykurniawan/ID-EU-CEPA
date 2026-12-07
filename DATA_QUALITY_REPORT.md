# Data quality and coverage

Generated 2026-12-07T16:14:14.738496+00:00

**Release status: incomplete research preview.**

| Jurisdiction | Extracted tariff rows | Official expected count | Independently verified |
|---|---:|---|---|
| EU | 9757 | Pending | No |
| ID | 11419 | Pending | No |

Duplicate/split codes: 2. Rows requiring review: 20. Non-ad-valorem or unresolved base duties: 1076.

- Full official Council PDFs acquired where reachable; extraction is automated and not independently certified.
- Official expected line counts and independent nomenclature reconciliation are pending.
- Historical GSP and current MFN observations are not ingested. Agreement base rates are not substitutes.
- Specific, compound, entry-price and TRQ duties remain raw; conditional duties are not converted to ad valorem equivalents.
- Product-specific origin rules require reading Annex 3-B; no automatic origin eligibility determination.
- No validated line-level COMEXT/BPS joins or classification concordances are currently published.
- Scenario years are relative to entry into force; no legal calendar start date is assumed.

See `public/data/quality.json` for machine-readable source diagnostics and `public/data/acquisition.json` for PDF hashes and retrieval dates.
