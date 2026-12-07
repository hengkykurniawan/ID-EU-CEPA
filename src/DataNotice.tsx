import type {Dataset} from './types';
import {dataNoticeKind} from './validation-status.mjs';
export default function DataNotice({data,loading,id}:{data:Dataset;loading:boolean;id:boolean}){
 const kind=dataNoticeKind(data,loading);
 if(kind===null)return null;
 const text=kind==='loading'?(id?'Memuat data resmi…':'Loading official data…'):
 kind==='empty'?(id?'Belum ada data tarif yang dimuat.':'No tariff dataset loaded.'):
 kind==='local-import'?(id?'Impor riset lokal · belum tersertifikasi':'Local research import · not certified'):
 (id?'Ekstraksi tarif memerlukan tinjauan. Lihat Pusat Data.':'Tariff extraction requires review. See the Data Centre.');
 return <div className={kind==='loading'?'context-note':'notice'} role="status"><div>{text}{kind==='review'&&<> <a href="#data">{id?'Pusat Data':'Data Centre'} ↗</a></>}</div></div>;
}
