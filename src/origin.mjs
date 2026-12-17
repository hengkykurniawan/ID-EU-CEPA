// All ranges are represented explicitly in the extracted HS 2022 annex.
export function normalizeHS(value) {
  const code=String(value??'').trim().replace(/[.\s]/g,'');
  return /^(\d{2}|\d{4}|\d{6}|\d{8})$/.test(code)?code:null;
}
export function lookupOrigin(data, value) {
  const code=normalizeHS(value);
  if(!code)return [];
  const hs=code.slice(0,6),lo=hs.padEnd(6,'0'),hi=hs.padEnd(6,'9');
  return data.groups.filter(g=>g.start<=hi&&g.end>=lo);
}
export function mappingStatus(data,code) {
  const groups=lookupOrigin(data,code);
  if(!groups.length)return 'missing';
  if(groups.length>1)return 'ambiguous';
  if(groups[0].warning)return 'source-warning';
  if(groups[0].rules.length>1||groups[0].rules.some(r=>r.scope))return 'variant';
  return 'mapped';
}
// Strict grammar: only independent, explicitly simple rules, never exceptions,
// textile tolerances, processing-specific rules, weight limits or cumulation.
export function parseSimpleRule(raw) {
  const s=raw.trim().replace(/\.$/,'').replace(/\s+/g,' ').replace(/Max\s*NOM/gi,'MaxNOM').replace(/\s*;\s*(or|and)\s*/gi,' $1 ');
  const pieces=s.split(/\s+(or|and)\s+/i);
  if(pieces.length!==1&&pieces.length!==3)return null;
  const terms=pieces.filter((_,i)=>i%2===0).map(term=>{
    if(/^(CC|CTH|CTSH)$/.test(term))return {type:term};
    const m=/^MaxNOM\s*(\d+(?:\.\d+)?)\s*%\s*\(EXW\)$/.exec(term);
    return m&&Number(m[1])<=100?{type:'MaxNOM',limit:Number(m[1])}:null;
  });
  return terms.some(t=>!t)?null:{operator:pieces.length===3?pieces[1].toLowerCase():'single',terms};
}
export function calculateOrigin(parsed,product,inputs,exw,nom) {
  if(!parsed||!/^\d{6,8}$/.test(product))return null;
  const codes=inputs.trim()?inputs.trim().split(/[\s,;]+/).map(x=>x.replace(/\./g,'')):[];
  const validInputs=codes.length>0&&codes.every(x=>/^\d{6}(\d{2})?$/.test(x));
  const price=exw.trim()===''?NaN:Number(exw),cost=nom.trim()===''?NaN:Number(nom);
  const ratio=Number.isFinite(price)&&price>0&&Number.isFinite(cost)&&cost>=0?(cost/price)*100:null;
  const terms=parsed.terms.map(t=>{
    if(t.type==='MaxNOM')return {term:t,pass:ratio===null?null:ratio<=t.limit+1e-10};
    const len={CC:2,CTH:4,CTSH:6}[t.type];
    return {term:t,pass:validInputs?codes.every(c=>c.slice(0,len)!==product.slice(0,len)):null};
  });
  const statuses=terms.map(t=>t.pass);
  const pass=parsed.operator==='or'?(statuses.includes(true)?true:statuses.every(s=>s===false)?false:null):
    statuses.includes(false)?false:statuses.every(s=>s===true)?true:null;
  return {pass,ratio,terms};
}
