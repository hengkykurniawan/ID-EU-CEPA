export const members = [ ['EU27_2020','European Union (27)'],['AT','Austria'],['BE','Belgium'],['BG','Bulgaria'],['HR','Croatia'],['CY','Cyprus'],['CZ','Czechia'],['DK','Denmark'],['EE','Estonia'],['FI','Finland'],['FR','France'],['DE','Germany'],['EL','Greece'],['HU','Hungary'],['IE','Ireland'],['IT','Italy'],['LV','Latvia'],['LT','Lithuania'],['LU','Luxembourg'],['MT','Malta'],['NL','Netherlands'],['PL','Poland'],['PT','Portugal'],['RO','Romania'],['SK','Slovakia'],['SI','Slovenia'],['ES','Spain'],['SE','Sweden'] ];
export const modules = [
  ['dashboard','Executive dashboard','Dasbor eksekutif'],['tariffs','Tariff explorer','Penjelajah tarif'],
  ['comparison','Before vs after CEPA','Sebelum dan sesudah CEPA'],['winners','Winners and losers','Penerima manfaat dan risiko'],
  ['commodities','Commodity analysis','Analisis komoditas'],['sectors','Sectoral analysis','Analisis sektoral'],
  ['timeline','Liberalisation timeline','Jadwal liberalisasi'],['trade','Bilateral trade','Perdagangan bilateral'],
  ['preferences','GSP preference utilisation','Pemanfaatan preferensi GSP'],['weighted','Trade-weighted tariffs','Tarif tertimbang perdagangan'],['impact','Economic impact & duty savings','Dampak ekonomi & penghematan bea'],
  ['origin','Rules of origin','Ketentuan asal barang'],['regulation','EUDR & CBAM','EUDR & CBAM'],
  ['nontariff','Non-tariff benefits','Manfaat nontarif'],
  ['data','Data centre','Pusat data'],['methodology','Methodology & references','Metodologi & referensi']
] as const;
export const sources = [
 {id:'texts',title:'European Commission · Agreement texts',url:'https://policy.trade.ec.europa.eu/eu-trade-relationships-country-and-region/countries-and-regions/indonesia/eu-indonesia-agreements/text-agreements_en',status:'reference'},
 ...[1,2,3,4,5,6].map(i=>({id:`council-add-${i}`,title:`Council · ST 11310/26 ADD ${i}`,url:`https://data.consilium.europa.eu/doc/document/ST-11310-2026-ADD-${i}/en/pdf`,status:'pending'})),
 {id:'taric',title:'European Commission · TARIC',url:'https://ec.europa.eu/taxation_customs/dds2/taric/taric_consultation.jsp?Lang=en',status:'not ingested'},
 {id:'comext',title:'Eurostat · COMEXT API documentation',url:'https://ec.europa.eu/eurostat/web/user-guides/data-browser/api-data-access/api-detailed-guidelines/prefixed-datasets',status:'not ingested'},
 {id:'gsp-use',title:'Eurostat · actual tariff preference use (DS-059339)',url:'https://ec.europa.eu/eurostat/api/dissemination/files?format=csv&dir=comext%2FCOMEXT_DATA%2FPREFERENCES',status:'observed trade values; see GSP preference utilisation'},
 {id:'bps',title:'BPS · Foreign trade',url:'https://www.bps.go.id/en/subject/8/export-import.html',status:'not ingested'},
 {id:'insw',title:'Indonesia National Single Window · INTR',url:'https://insw.go.id/intr',status:'not ingested'},
 {id:'seo',title:'SEO Amsterdam Economics · CEPA assessment (2026)',url:'https://www.government.nl/documents/2026/10/01/2026-111-estimated-economic-effects-of-eu-indonesia-cepa',status:'reference'},
 {id:'eudr',title:'European Commission · Deforestation regulation',url:'https://environment.ec.europa.eu/topics/forests/deforestation/regulation-deforestation-free-products_en',status:'reference'},
 {id:'cbam',title:'European Commission · Carbon Border Adjustment Mechanism',url:'https://taxation-customs.ec.europa.eu/carbon-border-adjustment-mechanism_en',status:'reference'}
];
export const dictionary:Record<string,[string,string]> = {
 subtitle:['Economic Observatory for Comprehensive Economic Partnership Agreement','Observatorium Ekonomi untuk Perjanjian Kemitraan Ekonomi Komprehensif'],menu:['Open navigation','Buka navigasi'],
 direction:['Trade direction','Arah perdagangan'],member:['EU member state','Negara anggota UE'],baseline:['Comparison baseline','Basis perbandingan'],year:['Implementation year','Tahun implementasi'],
 mfn2023:['Historical statutory MFN · 1 Jan 2023','MFN resmi historis · 1 Jan 2023'],applied:['Applied tariff · 15 Dec 2026','Tarif berlaku · 15 Des 2026'],base:['Agreement base · 1 Jan 2023','Tarif dasar · 1 Jan 2023'],mfn:['Current MFN · dated observations','MFN terkini · observasi bertanggal'],gsp:['Historical GSP · dated observations','GSP historis · observasi bertanggal'],
 pending:['Coverage verification pending. Extracted schedules are research inputs; completeness and legal applicability require verification.','Verifikasi cakupan belum selesai. Hasil ekstraksi merupakan input riset; kelengkapan dan keberlakuan hukum perlu diverifikasi.'],
 empty:['Awaiting official schedule extraction','Menunggu ekstraksi jadwal resmi'],emptyBody:['No fabricated or illustrative tariff rows are included. Check the Data centre for source availability.','Tidak ada baris tarif rekaan atau ilustratif. Periksa ketersediaan sumber di Pusat data.'],
 total:['Tariff lines','Pos tarif'],average:['Average tariff · after CEPA','Rata-rata tarif · setelah CEPA'],coverage:['Comparable coverage','Cakupan dapat dibandingkan'],savings:['Potential duty savings','Potensi penghematan bea'],
 reduction:['Reductions','Penurunan'],increase:['Increases','Kenaikan'],unchanged:['Unchanged','Tetap'],nonComparable:['Non-comparable','Tidak dapat dibandingkan'],dutyFree:['Duty-free after CEPA','Bebas bea setelah CEPA'],excluded:['Excluded lines','Pos dikecualikan'],
 tariffEvolution:['Tariff evolution','Perkembangan tarif'],dataCoverage:['Data coverage','Cakupan data'],distribution:['Distribution of changes','Distribusi perubahan'],paired:['Same comparable lines in both averages','Pos yang sama pada kedua rata-rata'],
 missing:['Unavailable','Belum tersedia'],observed:['Extracted lines','Pos hasil ekstraksi'],expected:['Official expected count','Jumlah resmi pembanding'],unverified:['Not independently reconciled','Belum direkonsiliasi independen'],
 search:['Search code or commodity','Cari kode atau komoditas'],all:['All','Semua'],level:['Classification level','Tingkat klasifikasi'],group:['Commodity group','Kelompok komoditas'],change:['Tariff change','Perubahan tarif'],
 product:['Commodity','Komoditas'],description:['Official description','Uraian resmi'],stage:['Staging category','Kategori tahapan'],before:['Before (%)','Sebelum (%)'],after:['Scheduled CEPA (%)','Jadwal CEPA (%)'],delta:['Change (pp)','Perubahan (pp)'],raw:['Raw base duty','Bea dasar asli'],source:['Source','Sumber'],status:['Status','Status'],
 export:['Export filtered data','Ekspor data terfilter'],prev:['Previous','Sebelumnya'],next:['Next','Berikutnya'],page:['Page','Halaman'],pagination:['Tariff-line pages','Halaman pos tarif'],goToPage:['Go to page','Ke halaman'],firstPage:['First page','Halaman pertama'],lastPage:['Last page','Halaman terakhir'],rows:['lines','pos'],
 scenario:['Scheduled CEPA tariff, not a customs quote. Provisional application starts 1 January 2027 (Year 0); later stages begin on 1 January. Full entry into force is separate.','Tarif jadwal CEPA, bukan tarif transaksi. Penerapan sementara mulai 1 Januari 2027 (Tahun 0); tahapan selanjutnya mulai 1 Januari. Pemberlakuan penuh berbeda.'],
 memberNote:['Member-state selection changes trade observations only. The EU customs tariff is common to all 27 member states.','Pilihan negara hanya memfilter perdagangan. Tarif kepabeanan UE sama untuk seluruh 27 negara anggota.'],
 tradeYear:['Trade observation year','Tahun observasi perdagangan'],value:['Customs value (EUR)','Nilai pabean (EUR)'],utilisation:['Preference utilisation (%)','Pemanfaatan preferensi (%)'],
 tradeMissing:['No matched official trade observations for this selection. Weighted tariffs and observed savings are unavailable.','Tidak ada observasi perdagangan resmi yang cocok. Tarif tertimbang dan penghematan berdasarkan perdagangan belum tersedia.'],
 load:['Import research dataset (JSON)','Impor dataset riset (JSON)'],imported:['Local research import · not certified','Impor riset lokal · belum tersertifikasi'],download:['Download dataset','Unduh dataset'],
 originNotice:['A lower tariff requires originating status and a valid preference claim. A tariff code alone does not establish eligibility.','Tarif preferensi memerlukan status asal dan klaim yang sah. Kode tarif saja tidak membuktikan kelayakan.'],
 research:['Economic research','Riset ekonomi'],assumptions:['Assumptions and limitations','Asumsi dan keterbatasan'],lineNote:['Schedule coverage counts tariff lines, including untraded lines. It is not a count of exported products.','Cakupan jadwal menghitung pos tarif, termasuk yang tidak diperdagangkan. Ini bukan jumlah produk ekspor.'],
 published:['Published source','Sumber terpublikasi'],review:['Extraction review','Tinjauan ekstraksi'],comparison:['Product comparison','Perbandingan produk'],select:['Select a tariff line','Pilih pos tarif'],
 reset:['Reset filters','Atur ulang filter'],light:['Light','Terang'],dark:['Dark','Gelap'],filter:['Filters','Filter'],
 error:['Dataset could not be loaded. The source and error are recorded below.','Dataset tidak dapat dimuat. Sumber dan kesalahan dicatat di bawah.']
};
