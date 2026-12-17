# Production readiness — research preview

The existing quality.json reports PDF inventory extraction, not legal certification. The release evidence script generates the checked-out revision, dataset checksum and numeric baseline coverage from the built artifact. The deployment workflow verifies these against the public URL.

## Mandatory gates (not certified)
- Official independently sourced CN2023 and BTKI2022 inventories: obtain leaf-code lists and run scripts/reconcile-nomenclature.mjs separately for EU and ID. Review legitimate schedule subdivisions and exceptions; exact code equality alone does not certify legal scope.
- Dated EU MFN and Indonesian MFN and EU GSP: existing acquisition pipeline must ingest authoritative numeric measures, with effective dates, origin eligibility, graduation and nomenclature concordances. Missing values remain null. Sources: https://taxation-customs.ec.europa.eu/online-services/online-services-and-databases-customs/eu-customs-tariff-taric_en ; https://jdih.kemenkeu.go.id/ ; https://eur-lex.europa.eu/ . No additional official observations supplied by this PR.
- Legal validation: separately review annual staging, special duties, TRQs, exclusions, origin and legal applicability against final legally effective instruments. External specialist review is outstanding.
- Economics: impact-scenarios.mjs implements a simplified fixed-world-price demand scenario and explicit special-duty arithmetic. It is not SMART, structural gravity, a forecast or a causal estimate. It is not wired into the UI; full competing-exporter modelling and calibrated elasticities are outstanding.
- Production: require CI, public revision/checksum verification and rendered browser tests after approved merge. No deployment authorised by this PR.

Run npm test and npm run build; after build run node scripts/release-evidence.mjs. For independent public verification run node scripts/verify-release.mjs and node scripts/check-live.mjs. Tests have been added but execution must be confirmed by CI. Do not mark any gate passed without dated evidence.
