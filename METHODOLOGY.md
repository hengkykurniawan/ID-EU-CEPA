# Calculation and research methodology

## Units and baselines

Percent rates are percentage points: `12` means 12%, not 0.12. Change is after minus before, in percentage points. A negative change is a reduction. Agreement base, dated current MFN and dated historical GSP are different observations. No generic GSP reduction is imputed.

## Annual staging

Annex 2-A defines Year 0 as the calendar year of entry into force. Later reductions take effect on 1 January. Council notice ST 16330/26 confirms provisional application on 1 January 2027, so Year 0 = 2027 and subsequent stages begin on 1 January of the corresponding year. Full entry into force remains legally distinct. See https://data.consilium.europa.eu/doc/document/ST-16330-2026-INIT/en/pdf.

| Category | Scenario calculation |
|---|---|
| A | Duty-free at entry into force |
| B3 / B5 / B7 / C / D | For terminal year N = 3/5/7/10/15: base × max(0,N−y)/(N+1), floored to one tenth of a percentage point |
| B5 50 | Half the base in years 0–4; zero from year 5 |
| MOP 50 | Base through year 14; half the base from year 15 |
| X | Excluded from elimination; no preferential rate inferred |
| Entry-price, TRQ and hybrid categories | Raw category retained; conditional eligibility and rate modelling pending |

Specific and compound duties remain in their original expression and units. Do not convert them to ad valorem rates without the required customs values, quantities, units and price conditions. Category A can establish a zero scheduled rate without establishing a comparable percentage baseline. Unresolved rows are excluded from numerical comparisons. Article 2.5's lower-applied-MFN provision and preference choice must be checked before using a scheduled rate for a transaction.

## Denominators

Reduction + increase + unchanged + non-comparable = all filtered tariff rows. Each percentage uses this total. Excluded lines are a separate flag and generally overlap the non-comparable category; do not add them again. Duty-free counts cover rows whose CEPA scheduled duty can be determined as zero, including some non-comparable baselines.

Before/after simple means use the same set of comparable pairs. No average is zero when there are no observations. Counts refer to legal tariff lines, including untraded lines, not firms or exported products.

Trade-weighted means use exact code AND classification-version matches, one reporter/partner/direction/year and consistent EUR values. The numerator and denominator use the same comparable observations. Report matched trade value as a share of all observed trade value and the distinct matched traded-product count. Do not mix member states with the EU aggregate, USD with EUR, or HS6 aggregates with CN8 lines. Mirror trade from Eurostat is not Indonesia-reported BPS trade.

## Customs savings and economic impact

Static user scenario: value × (baseline rate − CEPA scheduled rate) / 100 × preference-utilisation fraction. Negative amounts indicate additional scenario duty costs. This excludes VAT, excise, anti-dumping duties, quota scarcity, origin compliance costs, reclassification and behavioural responses. A preference is not automatically used when MFN is cheaper.

Trade creation, diversion, welfare, investment, productivity and regional effects require separate empirical or structural models. Published SEO estimates are labelled as model outputs. No gravity model is estimated by this app. Sector ranking by tariff reduction is not a welfare ranking.

Non-tariff benefits are treaty provisions and possible mechanisms, not quantified realised gains. Market access depends on schedules, reservations, covered entities, thresholds, implementation and origin requirements. EUDR/CBAM compliance is not removed by CEPA preferences.

## Extraction review

Council PDFs are primary. EC PDFs are separately retained for reconciliation. The automated parser retains raw duty strings, national classification and PDF page. Split/duplicate codes and alignment failures are flagged for manual review. Source text occurrence counts are an internal extraction check, not an independent official expected line count. Production certification remains blocked until external nomenclature and schedule reconciliation is complete.
