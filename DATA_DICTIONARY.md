# Data dictionary · schema version 1

## Dataset envelope

| Field | Type | Meaning |
|---|---|---|
| schemaVersion | integer | Currently 1; incompatible inputs rejected |
| generatedAt | ISO timestamp or null | UTC pipeline generation time, not tariff effective date |
| status | string | Extraction/import and certification status |
| rows | TariffLine[] | National eight-digit tariff rows |
| trade | TradeRow[] | Official observations, never synthetic fixtures |
| sources | Source[] | Provenance, retrieval state and hashes |
| coverage.EU / coverage.ID | object | observed row count, expected official count or null, independently verified flag |
| limitations | string[] | Material gaps visible to the user |

## TariffLine

| Field | Type | Meaning |
|---|---|---|
| id | string | Unique jurisdiction/code key; split rows receive explicit disambiguators |
| jurisdiction | EU or ID | Importing tariff jurisdiction |
| code | eight-digit string | Preserve leading zeros; EU CN8 or Indonesian BTKI8 |
| classification | string | CN2023 or BTKI2022; exact version required for joins |
| description | string | Extracted official line description; may be hierarchical shorthand |
| hierarchy | string | Extracted parent-heading context, if available |
| rawDuty | string | Original base duty including monetary units, percentages and conditions |
| base | nonnegative number or null | Unconditional ad valorem base, percentage points |
| stage | string | Original staging category, including special categories |
| mfn / gsp | Rate or null | Separate dated observations; never backfilled from base |
| source | HTTPS URL | Official source document |
| page | integer | One-based PDF page, not printed treaty page |
| review | parsed / verified / review | Automated extraction, independent verification, or unresolved |
| notes | string | Source asterisks, conditions and extraction issues |

`Rate = {value: number, date: YYYY-MM-DD, source: HTTPS URL}`. Missing values are null, not empty strings or zero.

HS2/4/6 grouping derives from the first 2/4/6 digits in the specified national nomenclature. Aggregation never creates a new tariff line or an assumed harmonised duty.

## TradeRow

`reporter`, `partner`, `direction` (ID-EU / EU-ID), `year` (2015+), `code`, `classification`, `value` (nonnegative number or null), `currency` (EUR/USD), `source` (HTTPS). Do not combine flow direction codes without explicitly mapping reporter imports/exports. Missing/confidential observations are null. Aggregate product codes such as TOTAL must not be joined to national eight-digit lines.

## Source

`id`, `title`, `url`, `status`; optional `retrieved_at`, `last_modified`, `bytes`, `sha256`, `pages`, `error`. Downloaded means acquired; it does not mean independently verified or legally in force.
