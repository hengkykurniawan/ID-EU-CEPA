import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {assertAuditIntegrity} from '../scripts/audit-integrity.mjs';

test('published audit evidence covers the exact schedule and rejects stale verification',()=>{
  const data=JSON.parse(fs.readFileSync(new URL('../public/data/observatory.json',import.meta.url)));
  assert.doesNotThrow(()=>assertAuditIntegrity(data));
  const changed=structuredClone(data);changed.rows[0].base=(changed.rows[0].base??0)+1;
  assert.throws(()=>assertAuditIntegrity(changed),/Schedule changed after audit/);
  const dropped=structuredClone(data);dropped.rows.pop();
  assert.throws(()=>assertAuditIntegrity(dropped),/Schedule changed after audit/);
  assert.doesNotThrow(()=>assertAuditIntegrity({...data,trade:[]}));
});
