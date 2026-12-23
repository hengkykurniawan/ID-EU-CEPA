export const isCN8=code=>/^\d{8}$/.test(code);
export const isGSPEligible=elig=>elig==='E2'||elig==='E5';
export const isGSPUsed=regime=>regime==='U20'||regime==='U21';
export const pur=(used,eligible)=>eligible>0?100*used/eligible:null;
export const emptyPreference=code=>({code,total:0,eligible:0,used:0,notUsed:0,unknownEligibleRegime:0,unknownEligibility:0,unknownRegime:0,breakdown:[]});
export function addRecord(out,record){
  const [code,procedure,elig,regime,value]=record;
  if(!Number.isFinite(value)||value<0)throw Error(`Invalid preference value for ${code}`);
  out.total+=value;
  if(elig==='EZ')out.unknownEligibility+=value;
  if(regime==='UZZ')out.unknownRegime+=value;
  if(isGSPEligible(elig)){
    out.eligible+=value;
    if(isGSPUsed(regime))out.used+=value;
    else if(regime==='UZZ')out.unknownEligibleRegime+=value;
    else out.notUsed+=value;
  }
  out.breakdown.push({procedure,eligibility:elig,regime,value});
  return out;
}
export function aggregatePreferences(records,procedure='all'){
  const map=new Map();const total=emptyPreference('TOTAL');
  for(const record of records){
    const [code,proc]=record;if(procedure!=='all'&&proc!==procedure)continue;
    if(code==='TOTAL'){addRecord(total,record);continue;}
    if(!map.has(code))map.set(code,emptyPreference(code));addRecord(map.get(code),record);
  }
  return {total,products:[...map.values()],matchedTotal:records.some(r=>r[0]==='TOTAL'&&(procedure==='all'||r[1]===procedure))};
}
export function sumPreferences(products){
  const sum=emptyPreference('FILTERED');for(const product of products)for(const k of ['total','eligible','used','notUsed','unknownEligibleRegime','unknownEligibility','unknownRegime'])sum[k]+=product[k];return sum;
}
export function validatePreferenceData(data){
  if(!data?.metadata||!Array.isArray(data.records)||data.columns?.join(',')!=='PRODUCT,STAT_PROCEDURE,ELIGIBILITY,IMPORT_REGIME,VALUE_EUR')throw Error('Invalid preference dataset');
  const keys=new Set();for(const r of data.records){if(!Array.isArray(r)||r.length!==5||typeof r[0]!=='string'||typeof r[1]!=='string'||typeof r[2]!=='string'||typeof r[3]!=='string'||!Number.isFinite(r[4])||r[4]<0)throw Error('Invalid preference record');const key=r.slice(0,4).join('|');if(keys.has(key))throw Error('Duplicate preference key');keys.add(key);}
  const procedures=['all',...new Set(data.records.map(r=>r[1]))];for(const procedure of procedures){const {total,products,matchedTotal}=aggregatePreferences(data.records,procedure); if(!matchedTotal)throw Error('Missing reported TOTAL');const sum=sumPreferences(products);for(const k of ['total','eligible','used','notUsed','unknownEligibleRegime','unknownEligibility','unknownRegime'])if(Math.abs(total[k]-sum[k])>0.01)throw Error(`Unreconciled ${procedure} ${k}`);}return data;
}
