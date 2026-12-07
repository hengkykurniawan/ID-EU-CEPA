import {test} from 'node:test';
import assert from 'node:assert/strict';
import {validationStatus} from '../src/validation-status.mjs';
test('notice reports actual review and dated-rate coverage without equating extraction with completeness',()=>{
 const d={rows:[{jurisdiction:'EU',review:'parsed',mfn:{value:0},gsp:null},{jurisdiction:'ID',review:'review',mfn:null,gsp:null}],trade:[{code:'TOTAL'},{code:'09011100'}],checks:{pdfInventory:{passed:true}}};
 assert.deepEqual(validationStatus(d),{total:2,reviewRows:1,inventoryPassed:true,mfn:1,gsp:0,eu:1,tradeLines:1});
 assert.equal(validationStatus({...d,status:'local-import-unverified'}).inventoryPassed,false);
 assert.equal(validationStatus({rows:[],trade:[]}).inventoryPassed,false);
});
