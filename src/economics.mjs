/** Pure calculations. Rates are percentage points, never fractions. */
export const STAGES = { A: 0, B3: 3, B5: 5, B7: 7, C: 10, D: 15 };
export const numeric = v => typeof v === 'number' && Number.isFinite(v) && v >= 0;
export const excluded = r => r.stage === 'X';
export function scheduledRate(row, year) {
  if (!Number.isInteger(year) || year < 0 || year > 15) throw Error('Year must be an integer from 0 to 15');
  if (row.review !== 'parsed' && row.review !== 'verified') return null;
  if (row.stage === 'A') return 0;
  const end = STAGES[row.stage];
  if ((end !== undefined && year >= end) || (row.stage === 'B5 50' && year >= 5)) return 0;
  if (!numeric(row.base)) return null;
  if (row.stage === 'B5 50') return Math.floor((row.base / 2 + 1e-10)*10)/10;
  if (row.stage === 'MOP 50') return year < 15 ? row.base : Math.floor((row.base / 2 + 1e-10)*10)/10;
  if (end === undefined) return null;
  // Annex 2-A §7: round down to a tenth. A small epsilon only corrects FP representation.
  return Math.floor((row.base * Math.max(0, end - year) / (end + 1) + 1e-10) * 10) / 10;
}
export function appliedObservation(row) {
  const date='2026-12-15';
  const current=r=>r?.date===date&&numeric(r.value)?r:null;
  if(row.jurisdiction==='ID')return current(row.mfn);
  if(row.jurisdiction!=='EU')return null;
  const suspended=['01','02','04','05','15','25','26','27','44'].includes(row.code.slice(0,2));
  const mfn=current(row.mfn),gsp=current(row.gsp);
  if(suspended||mfn?.value===0)return mfn;
  if(gsp)return gsp;
  return null;
}
export function baselineObservation(row, baseline) {
  return baseline==='applied'?appliedObservation(row):baseline==='base'?null:row[baseline];
}
export function baselineRate(row, baseline) {
  const value = baseline === 'base' ? row.base : baselineObservation(row,baseline)?.value;
  return numeric(value) ? value : null;
}
export function availableBaselines(rows) {
  return ['applied','base','mfn', ...(rows.some(r=>r.mfn2023)?['mfn2023']:[]), ...(rows.some(r=>r.jurisdiction==='EU')?['gsp']:[])];
}
export function compare(row, baseline, year) {
  const before = baselineRate(row, baseline), after = scheduledRate(row, year);
  const delta = before === null || after === null ? null : after - before;
  return { before, after, delta, change: delta === null ? 'nonComparable' : Math.abs(delta) < 1e-8 ? 'unchanged' : delta < 0 ? 'reduction' : 'increase' };
}
export function summary(rows, baseline, year) {
  const counts = { reduction: 0, increase: 0, unchanged: 0, nonComparable: 0 };
  let before = 0, after = 0, comparable = 0, dutyFree = 0, exclusions = 0;
  for (const row of rows) {
    const c = compare(row, baseline, year); counts[c.change]++;
    if (c.delta !== null) { before += c.before; after += c.after; comparable++; }
    if (c.after === 0) dutyFree++;
    if (excluded(row)) exclusions++;
  }
  return { total: rows.length, counts, comparable, dutyFree, exclusions,
    averageBefore: comparable ? before / comparable : null, averageAfter: comparable ? after / comparable : null,
    coverage: rows.length ? comparable / rows.length * 100 : null };
}
export function weighted(rows, trades, baseline, year) {
  const map = new Map(rows.map(r => [r.classification + ':' + r.code, r]));
  let observed = 0, covered = 0, before = 0, after = 0, matched = 0;
  const seen = new Set();
  for (const t of trades) {
    // TOTAL/HS aggregates can coexist with detailed CN rows; including both double-counts value.
    if (!/^\d{8}$/.test(t.code)) continue;
    if (t.currency !== 'EUR' || !numeric(t.value)) continue;
    observed += t.value;
    const row = map.get(t.classification + ':' + t.code);
    if (!row) continue;
    const c = compare(row, baseline, year);
    if (c.delta === null) continue;
    covered += t.value; before += t.value * c.before / 100; after += t.value * c.after / 100;
    if(t.value>0)seen.add(row.id);
    matched++;
  }
  return { observed, covered, matched, productsTraded: seen.size, coverage: observed ? covered / observed * 100 : null,
    before: covered ? before / covered * 100 : null, after: covered ? after / covered * 100 : null,
    savings: covered ? before - after : null };
}
export function filterRows(rows, {direction='ID-EU', query='', prefix='', change='all', baseline='base', year=0}) {
  const jur = direction === 'ID-EU' ? 'EU' : 'ID', q = query.toLowerCase().trim();
  return rows.filter(r => r.jurisdiction === jur && r.code.startsWith(prefix) &&
    (!q || `${r.code} ${r.description} ${r.hierarchy || ''}`.toLowerCase().includes(q)) &&
    (change === 'all' || compare(r, baseline, year).change === change));
}
export function csvCell(value) {
  let s = String(value ?? '');
  if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; // spreadsheet formula injection protection
  return '"' + s.replaceAll('"', '""') + '"';
}
export function csvExport(rows, baseline, year) {
  return '\uFEFF' + [
    ['jurisdiction','code','classification','description','base_raw','stage','baseline','baseline_date','baseline_source','before_pct','cepa_scheduled_pct','delta_pp','change','source','pdf_page','review'],
    ...rows.map(r => {const c=compare(r,baseline,year); return [r.jurisdiction,r.code,r.classification,r.description,r.rawDuty,r.stage,baseline,baseline==='base'?'2023-01-01':baselineObservation(r,baseline)?.date,baseline==='base'?r.source:baselineObservation(r,baseline)?.source,c.before,c.after,c.delta,c.change,r.source,r.page,r.review];})
  ].map(row=>row.map(csvCell).join(',')).join('\r\n');
}
export function validateDataset(data) {
  if (!data || data.schemaVersion !== 1 || !Array.isArray(data.rows) || data.rows.length > 50000 || !Array.isArray(data.trade) || !Array.isArray(data.sources) || !data.coverage) throw Error('Unsupported dataset schema');
  const ids = new Set();
  for (const r of data.rows) {
    if (!r.id || ids.has(r.id)) throw Error('Duplicate tariff line: ' + r.id);
    ids.add(r.id);
    if (!['EU','ID'].includes(r.jurisdiction) || !/^\d{8}$/.test(r.code) || typeof r.description !== 'string' || typeof r.stage !== 'string' || typeof r.classification !== 'string' || !['parsed','verified','review'].includes(r.review) || typeof r.source !== 'string' || !/^https:\/\//.test(r.source) || !Number.isInteger(r.page) || r.page < 1) throw Error('Invalid tariff line: ' + r.id);
    if (r.base !== null && !numeric(r.base)) throw Error('Invalid base rate');
    for (const k of ['mfn','gsp','mfn2023']) if ((k==='mfn2023'?r[k]!=null:r[k]!==null) && (!r[k] || !numeric(r[k].value) || !/^\d{4}-\d{2}-\d{2}$/.test(r[k].date) || !/^https:\/\//.test(r[k].source))) throw Error('Missing rate provenance');
  }
  const tradeKeys = new Set();
  for (const t of data.trade) {
    const key=[t.reporter,t.partner,t.direction,t.year,t.code,t.classification,t.source].join(':');
    if (tradeKeys.has(key)) throw Error('Duplicate trade observation');
    tradeKeys.add(key);
    if (!['ID-EU','EU-ID'].includes(t.direction) || !Number.isInteger(t.year) || t.year<2015 || typeof t.code!=='string' || typeof t.classification!=='string' || !['EUR','USD'].includes(t.currency) || (t.value!==null&&!numeric(t.value)) || !/^https:\/\//.test(t.source)) throw Error('Invalid trade observation');
  }
  return data;
}
