# Rules of origin: source, coverage and validation

Snapshot: Council ST 11310/26 ADD 6, 11 November 2026, Annexes 3-A–3-F.
Source: https://data.consilium.europa.eu/doc/document/ST-11310-2026-ADD-6/en/pdf
SHA-256: `7a05075d33497eb00947aeebd12b0f90a06271f09661a84d8996a4d21d7d2216`.
The Annex 3-B list is expressed in HS 2022 and applies in both directions. PDF pages 19–87 (69 pages) contained 643 non-header rows including section and chapter headings, yielding 460 indexed ranges and 495 rule variants across 96 chapters. Product-description variants and the section/chapter notes are retained. The annex PDF is the authority for interpretation.

Reproduce: obtain the exact source PDF, install PyMuPDF 1.26.x, and run `python scripts/extract_origin.py /path/to/annex.pdf`. The extractor rejects a changed document hash and missing tables. The JSON is checked into the repository so the app does not require network access during a build or at runtime (beyond fetching its own static assets).

## Coverage (schedule inventory as of 17 December 2026)

This is prefix matching, not legal nomenclature certification.

| Import tariff schedule | Lines | Unique unambiguous range | Of those, description variants | Unmapped | Overlapping | Malformed range candidate |
|---|---:|---:|---:|---:|---:|---:|
| EU (CN2023) | 9,755 | 9,626 | 404 | 32 | 5 | 92 |
| Indonesia (BTKI2022) | 11,419 | 11,284 | 417 | 24 | 6 | 105 |
| Both | 21,174 | 20,910 | 821 | 56 | 11 | 197 |

Specific source problems flagged for authoritative review:
- PDF p. 68 prints `315.81-7326.90` after 7315.20; the inferred 7315.81 lower endpoint is only a candidate, not an accepted legal correction.
- PDF p. 80 prints `8518.21-8418.29`; the inferred 8518.29 upper endpoint is also only a candidate.
- PDF p. 29 gives both `2501` and `25.01-25.30` rows, with different rules. Both are shown, never automatically resolved.
- No extracted ranges cover the schedule's HS6 prefixes 271600, 820760, 846224, 846225, 880610–880799 (observed codes only), and Indonesia's 990110/20/30/40/90. These may represent omissions, national special codes, or nomenclature issues. Do not equate missing rules with exclusion or zero duty.
- Annex 3-B-1 crab origin quota: 376 tonnes annually, subject to quota administration and claim text. Annex 3-B-2 product/country list: conditions of Art. 3.3 apply; the actual notices/activation and available quota have not been independently verified.
- Proof of origin: Annex 3-C, exact English text PDF p. 97, Bahasa Indonesia p. 116; Annex 3-D explanatory notes p. 117, Annex 3-E Andorra p. 121 and 3-F San Marino p. 122. Chapter 3 is in ST 11310/26 INIT. The observatory links to those official texts.

The calculator handles only standalone CC, CTH, CTSH and MaxNOM as well as unqualified two-term alternatives/conjunctions. It does not interpret legally complex text or tolerances, verify production and materials, certify legal origin, establish tariff preference entitlement or replace a customs ruling. Unresolved rules and all complex variants require human review. The evidence checklist is user-reported; its completion is not certification.
