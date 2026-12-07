# Indonesia–EU CEPA Economic Observatory

Interactive research application for the tariff schedules and wider economic implications of CEPA.

**Release status: research preview, not a certified complete production dataset.** Official PDFs are acquired reproducibly. Automated extraction, current MFN, historical GSP, trade joins and legal applicability have separate coverage checks. Never interpret unavailable fields as zero.

Production target: https://hengkykurniawan.github.io/ID-EU-CEPA/

Repository: https://github.com/hengkykurniawan/ID-EU-CEPA

## Features

- Fifteen modules: executive dashboard, tariffs, before/after, tariff beneficiaries and risks, commodities, sectors, timeline, bilateral trade, weighted tariffs, duty savings, origin, EUDR/CBAM, non-tariff benefits, data centre and methodology.
- Both directions, all 27 EU member states, HS2/4/6 and national eight-digit filters, full extracted commodity selectors and description search.
- Three independent baselines, relative years 0–15, line-level provenance and raw specific/compound duties.
- ECharts, genuine XLSX and CSV exports, responsive layout, English/Indonesian UI and light/dark preferences.
- No embedded credentials, backend service, tracking or paid API required to browse.

## Local development

Requires Node 22+ and Python 3.12+.

```sh
npm ci                 # npm install only for initial lockfile bootstrap
npm run dev
npm test
npm run build
npx playwright install chromium
npm run test:e2e
```

## Update official sources

```sh
python -m pip install -r requirements.txt
python scripts/acquire.py
python scripts/extract.py
node scripts/validate.mjs
```

The acquisition workflow runs on changes to acquisition/extraction code or manual dispatch. Failed sources remain visible in the report. Raw PDFs and text are retained as Actions audit artifacts, not bundled into the site. No failed update should silently replace a previously verified dataset: inspect the diff before accepting a new release.

## Architecture

`src/economics.mjs` contains pure calculation and validation functions, tested directly by Node. React/TypeScript composes the shell and modules; ECharts and ExcelJS load on demand. The Python pipeline writes a versioned JSON dataset with source URLs, dates, hashes and row page references. The browser never calculates duties for unresolved extraction rows. Hash navigation and relative Vite assets support the project Pages URL and renames without hardcoded old paths.

## Data release gate

Production certification requires reconciliation against the complete official CN2023/BTKI2022 lists and source schedules; reviewed split/duplicate lines, specific duties and quotas; dated MFN/GSP and origin joins; official trade coverage and concordances; passing CI/browser checks; and live URL verification. Passing code tests does not certify the data. See DATA_QUALITY_REPORT.md for current evidence.

See DATA_SOURCES.md, DATA_DICTIONARY.md, METHODOLOGY.md and DEPLOYMENT.md.
