import type {Dataset} from './types';
import {validationStatus} from './validation-status.mjs';
export default function DataNotice({data,loading,id}:{data:Dataset;loading:boolean;id:boolean}){
 const s=validationStatus(data);
 const text=loading?(id?'Memuat data resmi…':'Loading official data…'):!s.total?(id?'Belum ada data tarif yang dimuat.':'No tariff dataset loaded.'):
 data.status==='local-import-unverified'?(id?'Impor riset lokal · belum tersertifikasi':'Local research import · not certified'):
 (s.inventoryPassed?(id?'Inventaris pos tarif sudah diperiksa terhadap PDF resmi dengan mesin ekstraksi kedua.':'Tariff-line inventory checked against official PDFs using a second extraction engine.'):(id?'Inventaris pos tarif belum lolos verifikasi PDF independen.':'Tariff-line inventory has not yet passed independent PDF verification.'))+
 ` ${s.total.toLocaleString()} ${id?'pos':'lines'}; ${s.reviewRows} ${id?'perlu tinjauan ekstraksi':'require extraction review'}. `+
 (id?`Cakupan MFN: ${s.mfn}/${s.total}; GSP historis UE: ${s.gsp}/${s.eu}; observasi perdagangan 8 digit: ${s.tradeLines.toLocaleString()}.`:`MFN coverage: ${s.mfn}/${s.total}; historical EU GSP: ${s.gsp}/${s.eu}; eight-digit trade observations: ${s.tradeLines.toLocaleString()}.`);
 return <div className="notice" role="status"><span aria-hidden="true">ⓘ</span><div>{text}{!loading&&s.total>0&&<><p>{id?'Data pembanding yang belum tersedia tidak berarti tarif nol. Ketentuan asal, kesesuaian klasifikasi dan keberlakuan hukum masih perlu verifikasi.':'Missing comparison data do not mean zero tariffs. Origin eligibility, classification equivalence and legal applicability remain separate checks.'}</p><a href="#data">{id?'Lihat pemeriksaan yang selesai dan data yang masih kurang':'View completed checks and remaining data gaps'} ↗</a></>}</div></div>;
}
