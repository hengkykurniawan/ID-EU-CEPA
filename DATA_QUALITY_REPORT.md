# Data quality and coverage

**Research preview; comparison coverage remains incomplete.**

Independent PDF code/page inventory: passed.

| Jurisdiction | Available tariff lines | Independently counted PDF lines |
|---|---:|---:|
| EU | 9755 | 9755 |
| ID | 11419 | 11419 |

Simple base-rate and staging comparisons: 20,100/20,100; mismatches: 0. Extraction review flags: 0. Specific/compound/unresolved numeric bases: 1,074; these are not treated as zero.

| Comparison input | Available |
|---|---:|
| Independent MFN snapshot, 1 Jan 2023 | 0/21174 |
| Dated numeric MFN rates | 5/21174 |
| Dated historical EU GSP rates | 5/9755 |
| Eight-digit trade observations | 15988 |

Trade partitions: EU27_2020 / EU-ID / 2023 / CN2023; EU27_2020 / ID-EU / 2023 / CN2023; NL / EU-ID / 2023 / CN2023; NL / ID-EU / 2023 / CN2023.

PDF extraction checks do not certify legal applicability, external nomenclature equivalence, origin eligibility, or a customs quote.

- Full official Council PDFs acquired where reachable; extraction is automated and not independently certified.
- Historical GSP and current MFN observations are not ingested. Agreement base rates are not substitutes.
- Specific, compound, entry-price and TRQ duties remain raw; conditional duties are not converted to ad valorem equivalents.
- Product-specific origin rules require reading Annex 3-B; no automatic origin eligibility determination.
- PDF inventory is checked independently; external CN/BTKI code-list reconciliation and legal applicability remain separate checks.
- CN2023 COMEXT observations ingested for EU27 and Netherlands; only exact CN2023 EU-import matches are comparable. BPS and BTKI concordances remain unavailable.
- Pilot MFN/GSP observations from secondary TARIC mirror, checked 15 Dec 2026; no independent official transaction certification. See each baseline source. Other missing observations remain null.
- CEPA provisional application begins 1 January 2027 (Council ST 16330/26); Year 0 is 2027. Scheduled rates are not certified transaction quotes.

Evidence: `public/data/quality.json`, `public/data/validation.json`, `public/data/line-trade-acquisition.json`, `public/data/taric-acquisition.json`.
