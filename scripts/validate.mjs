import fs from 'node:fs';
import assert from 'node:assert/strict';
import {validateDataset,summary} from '../src/economics.mjs';
import {assertAuditIntegrity} from './audit-integrity.mjs';
const dataset=validateDataset(JSON.parse(fs.readFileSync('public/data/observatory.json','utf8')));
assertAuditIntegrity(dataset);
const quality=JSON.parse(fs.readFileSync('public/data/quality.json','utf8'));
assert.equal(quality.checks.scheduleSha256,dataset.checks.scheduleSha256,'Quality report belongs to a different schedule');
assert.equal(quality.comparisonCoverage.tariffLines,dataset.rows.length);
assert.equal(quality.comparisonCoverage.trade8DigitObservations,dataset.trade.filter(r=>/^\d{8}$/.test(r.code)).length);
for(const j of ['EU','ID']){
 const rows=dataset.rows.filter(r=>r.jurisdiction===j);
 assert.equal(dataset.coverage[j].observed,rows.length);
 for(const b of ['base','mfn','gsp','applied','mfn2023']) for(let y=0;y<=15;y++){
  const s=summary(rows,b,y);assert.equal(Object.values(s.counts).reduce((a,b)=>a+b),rows.length);
  assert.ok(s.dutyFree<=s.total&&s.comparable<=s.total);
 }
}
assert.ok(fs.existsSync('dist/index.html'));
console.log('Schema, row counts, all baseline/year denominators and build artifact validated.',dataset.rows.length,'rows.');
if(!dataset.coverage.EU.verified||!dataset.coverage.ID.verified)console.warn('Coverage is NOT independently certified. Research-preview disclosure required.');
