import { compare, csvExport, baselineObservation } from './economics.mjs';
import type {TariffLine,Baseline} from './types';
export function downloadBlob(data:BlobPart,name:string,type:string) {
  const url=URL.createObjectURL(new Blob([data],{type})),a=document.createElement('a');
  a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
export async function exportData(rows:TariffLine[],baseline:Baseline,year:number,format:'csv'|'xlsx') {
  if(format==='csv'){downloadBlob(csvExport(rows,baseline,year),`cepa-${baseline}-y${year}.csv`,'text/csv;charset=utf-8');return;}
  const ExcelJS=await import('exceljs');
  const book=new ExcelJS.default.Workbook();book.creator='CEPA Economic Observatory';
  const sheet=book.addWorksheet('Tariff lines');
  sheet.addRow(['Jurisdiction','Code','Classification','Description','Raw duty','Stage','Baseline','Baseline date','Baseline source','Before %','CEPA scheduled %','Change pp','Source','PDF page','Review']);
  rows.forEach(r=>{const c=compare(r,baseline,year);sheet.addRow([r.jurisdiction,r.code,r.classification,r.description,r.rawDuty,r.stage,baseline,baseline==='base'?'2023-01-01':baselineObservation(r,baseline)?.date,baseline==='base'?r.source:baselineObservation(r,baseline)?.source,c.before,c.after,c.delta,r.source,r.page,r.review]);});
  sheet.getRow(1).font={bold:true};sheet.getColumn(2).numFmt='@';sheet.getColumn(4).width=65;sheet.getColumn(11).width=50;
  const meta=book.addWorksheet('Methodology');meta.addRows([['Implementation year',year],['Baseline',baseline],['Interpretation','Scheduled scenario; verify origin, quotas, current MFN, and legal applicability.'],['Missing values','Blank cells are missing, never zero.'],['Denominator','Filtered tariff lines, not products actually traded.']]);
  downloadBlob(await book.xlsx.writeBuffer() as ArrayBuffer,`cepa-${baseline}-y${year}.xlsx`,'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
}
