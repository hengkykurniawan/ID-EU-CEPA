# Changelog

## Deployment repair · 2026-12-07

- Identified blank-page cause: branch/Jekyll publishing served the uncompiled React entry point while the compiled deployment was blocked by browser-test failures.
- Added explicit filter accessibility names, precise browser-test selectors, and protection against an in-flight official dataset request overwriting a local import.
- Added explicit Pages Actions-source selection and live desktop/mobile rendering checks after deployment.
- Added a visible bootstrap message and JavaScript-disabled explanation so a missing client script does not produce an entirely empty document.

## 0.1.0 · 2026-12-07

- Renamed repository to ID-EU-CEPA and aligned the target project Pages path.
- Replaced the single-file illustrative prototype with modular React/TypeScript source and a pure tested calculation engine.
- Added official full-PDF acquisition, conservative extraction, provenance and machine-readable coverage diagnostics.
- Added bilateral tariff-line search, separate baselines, years 0–15, commodity comparison, CSV/XLSX exports, bilingual UI and themes.
- Added research, origin, regulatory and non-tariff benefit modules with official references.
- Added CI, data validation and desktop/mobile integration tests.
- Release remains a research preview pending independent coverage certification and missing rate/trade joins. Consult the current data-quality report rather than treating this changelog as evidence of completion.

## 7 December 2026 — validation and stale release repair

- Independently checked every PDF code/page pair and all 20,100 numeric base rates/staging categories; no discrepancies.
- Added 15,988 CN2023 eight-digit COMEXT observations for EU27/Netherlands, 2023; preserved aggregate history.
- Acquired official TARIC source workbooks; withheld MFN/GSP population pending dated, concordant interpretation.
- Bound audit evidence to a schedule fingerprint, serialized dataset updates and blocked stale proof from publication.
- Added exact deployed-dataset hash verification and explicit completed/pending checks in the Data Centre.
- Distinguished missing observations from zero tariffs and exposed available product-trade years.

## 7 December 2026 — remove the global coverage banner and empty comparisons

- Removed the repeated coverage banner for independently checked official schedules; full coverage evidence remains in the Data Centre.
- Baseline selectors and commodity comparisons now show only baselines with actual rates. Missing MFN/GSP data are not presented as zero or offered as empty comparisons.
- Changing direction or importing another dataset resets an unavailable baseline to the agreement base.
- Kept loading, missing-dataset, local-import and extraction-review notices.
- Moved the detailed quality table off the executive dashboard; no tariff data or audit evidence were deleted.
