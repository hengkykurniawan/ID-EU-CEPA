import {test} from 'node:test';
import assert from 'node:assert/strict';
import {validationStatus,dataNoticeKind} from '../src/validation-status.mjs';
test('notice reports actual review and dated-rate coverage without equating extraction with completeness',()=>{
 const d={rows:[{jurisdiction:'EU',review:'parsed',mfn:{value:0},gsp:null},{jurisdiction:'ID',review:'review',mfn:null,gsp:null}],trade:[{code:'TOTAL'},{code:'09011100'}],checks:{pdfInventory:{passed:true}}};
 assert.deepEqual(validationStatus(d),{total:2,reviewRows:1,inventoryPassed:true,mfn:1,gsp:0,eu:1,tradeLines:1});
 assert.equal(validationStatus({...d,status:'local-import-unverified'}).inventoryPassed,false);
 assert.equal(validationStatus({rows:[],trade:[]}).inventoryPassed,false);
});

test('passed official schedules do not show a global missing-data banner',()=>{
 const data={rows:[{jurisdiction:'EU',review:'parsed',mfn:null,gsp:null}],trade:[],checks:{pdfInventory:{passed:true}}};
 assert.equal(dataNoticeKind(data),null);
 assert.equal(dataNoticeKind(data,true),'loading');
 assert.equal(dataNoticeKind({...data,status:'local-import-unverified'}),'local-import');
 assert.equal(dataNoticeKind({...data,checks:{}}),'review');
 assert.equal(dataNoticeKind({...data,rows:[]}),'empty');
 assert.equal(dataNoticeKind({...data,rows:[{...data.rows[0],review:'review'}]}),'review');
});
