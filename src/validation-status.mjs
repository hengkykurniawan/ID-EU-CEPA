export function validationStatus(data){
 const rows=data.rows||[],eu=rows.filter(r=>r.jurisdiction==='EU');
 return {total:rows.length,reviewRows:rows.filter(r=>r.review==='review').length,
   inventoryPassed:data.status!=='local-import-unverified'&&data.checks?.pdfInventory?.passed===true,
   mfn:rows.filter(r=>r.mfn?.value!=null).length,gsp:eu.filter(r=>r.gsp?.value!=null).length,
   eu:eu.length,tradeLines:(data.trade||[]).filter(r=>/^\d{8}$/.test(r.code)).length};
}

export function dataNoticeKind(data,loading=false){
 if(loading)return 'loading';
 const s=validationStatus(data);
 if(!s.total)return 'empty';
 if(data.status==='local-import-unverified')return 'local-import';
 if(!s.inventoryPassed||s.reviewRows>0)return 'review';
 return null;
}
