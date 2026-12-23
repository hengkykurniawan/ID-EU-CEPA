# Production readiness — research preview

The existing quality.json reports PDF inventory extraction, not legal certification. The release evidence script generates the checked-out revision, dataset checksum and numeric baseline coverage from the built artifact. The deployment workflow verifies these against the public URL.

## Mandatory gates (not certified)
- Official independently sourced CN2023 and BTKI2022 inventories: obtain leaf-code lists and run scripts/reconcile-nomenclature.mjs separately for EU and ID. Review legitimate schedule subdivisions and exceptions; exact code equality alone does not certify legal scope.
- Dated EU MFN and Indonesian MFN and EU GSP: existing acquisition pipeline must ingest authoritative numeric measures, with effective dates, origin eligibility, graduation and nomenclature concordances. Missing values remain null. Sources: https://taxation-customs.ec.europa.eu/online-services/online-services-and-databases-customs/eu-customs-tariff-taric_en ; https://jdih.kemenkeu.go.id/ ; https://eur-lex.europa.eu/ . No additional official observations supplied by this PR.
- Legal validation: separately review annual staging, special duties, TRQs, exclusions, origin and legal applicability against final legally effective instruments. External specialist review is outstanding.
- Economics: impact-scenarios.mjs implements a simplified fixed-world-price demand scenario and explicit special-duty arithmetic. It is not SMART, structural gravity, a forecast or a causal estimate. It is not wired into the UI; full competing-exporter modelling and calibrated elasticities are outstanding.
- Production: require CI, public revision/checksum verification and rendered browser tests after approved merge. No deployment authorised by this PR.

Run npm test and npm run build; after build run node scripts/release-evidence.mjs. For independent public verification run node scripts/verify-release.mjs and node scripts/check-live.mjs. Tests have been added but execution must be confirmed by CI. Do not mark any gate passed without dated evidence.

## 23 December 2026 release checks

- CEPA provisional application is confirmed for 1 January 2027 in [Council ST 16330/26](https://data.consilium.europa.eu/doc/document/ST-16330-2026-INIT/en/pdf). This establishes calendar Year 0 and later 1 January stages, not full entry into force or a transaction-level tariff quote.
- The [Commission's customs guidance](https://taxation-customs.ec.europa.eu/customs/international-affairs/third-countries/indonesia_en) and December rules-of-origin guide require exporter statements at launch. The origin explorer disables importer knowledge at launch and explains the GSP transition. Pending domestic notifications and exceptions are not silently treated as eligible.
- Eurostat GSP preference use is now a separate observed-data module with verified reference-year CN descriptions and reconciled EUR values for NL and EU27. It does not fill missing statutory tariff rates or legal-certification gates. Source metadata and raw Dutch extracts are downloadable.
- Remaining production priorities: authoritative dated tariff measures and conditional duties (including origin/group and measure conditions), verified CN/BTKI correspondence across annual revisions, unresolved origin variants, newer bilateral trade observations, and independently reviewed economic modelling. Preserve missing-data states until resolved.
