import fs from 'node:fs';
import assert from 'node:assert/strict';
import {validateDataset,summary} from '../src/economics.mjs';
const dataset=validateDataset(JSON.parse(fs.readFileSync('public/data/observatory.json','utf8')));
for(const j of ['EU','ID']){
 const rows=dataset.rows.filter(r=>r.jurisdiction===j);
 assert.equal(dataset.coverage[j].observed,rows.length);
 for(const b of ['base','mfn','gsp']) for(let y=0;y<=15;y++){
  const s=summary(rows,b,y);assert.equal(Object.values(s.counts).reduce((a,b)=>a+b),rows.length);
  assert.ok(s.dutyFree<=s.total&&s.comparable<=s.total);
 }
}
assert.ok(fs.existsSync('dist/index.html'));
console.log('Schema, row counts, all baseline/year denominators and build artifact validated.',dataset.rows.length,'rows.');
if(!dataset.coverage.EU.verified||!dataset.coverage.ID.verified)console.warn('Coverage is NOT independently certified. Research-preview disclosure required.');
