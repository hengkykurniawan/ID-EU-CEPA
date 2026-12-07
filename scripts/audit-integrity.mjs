import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';

export function scheduleFingerprint(rows) {
  const fields=['id','code','jurisdiction','classification','rawDuty','base','stage','source','page','review','description','hierarchy','notes'];
  const projection=[...rows].sort((a,b)=>a.id<b.id?-1:a.id>b.id?1:0).map(row=>fields.map(k=>
    row[k]==null?null:k==='base'?row[k].toFixed(8):String(row[k])));
  return createHash('sha256').update(JSON.stringify(projection)).digest('hex');
}

export function assertAuditIntegrity(data) {
  assert.equal(data.checks?.pdfInventory?.passed,true,'Published tariff inventory must pass independent PDF verification');
  assert.equal(data.checks.scheduleSha256,scheduleFingerprint(data.rows),'Schedule changed after audit; rerun scripts/audit_schedules.py');
  const audits=data.checks.simpleRatesAndStages||[];
  assert.equal(audits.reduce((n,a)=>n+a.independentlyCompared,0),data.rows.filter(r=>r.base!==null).length,'Simple-rate check coverage is incomplete');
  assert.ok(audits.every(a=>a.uncompared===0&&a.mismatches.length===0),'Rate or staging discrepancies require review');
  for(const a of data.checks.pdfInventory.sources){
    assert.ok(a.passed&&a.missing.length===0&&a.extra.length===0);
    assert.equal(a.datasetLines,data.rows.filter(r=>r.source===a.source).length);
    assert.equal(data.sources.find(s=>s.url===a.source)?.sha256,a.sha256,'Source PDF hash differs from audit');
  }
}
