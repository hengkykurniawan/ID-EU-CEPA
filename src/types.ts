export type Rate = { value: number; date: string; source: string } | null;
export interface TariffLine {
  id: string; jurisdiction: 'EU'|'ID'; code: string; description: string; hierarchy?: string;
  classification: string; rawDuty: string; base: number|null; stage: string;
  mfn: Rate; gsp: Rate; mfn2023?: Rate; source: string; page: number; review: string; notes: string;
}
export interface TradeRow {
  reporter: string; partner: string; direction: 'ID-EU'|'EU-ID'; year: number; code: string;
  classification: string; value: number|null; currency: 'EUR'|'USD'; source: string;
}
export interface Source { id: string; url: string; title: string; status: string; sha256?: string; retrieved_at?: string; error?: string; pages?: number; }
export interface Dataset {
  checks?: {checkedAt?:string;scheduleSha256?:string;pdfInventory?: {passed:boolean};simpleRatesAndStages?:{eligibleSimpleRows:number;independentlyCompared:number;uncompared:number;mismatches:unknown[]}[]};
  schemaVersion: 1; generatedAt: string|null; status: string;
  rows: TariffLine[]; trade: TradeRow[]; sources: Source[];
  coverage: { EU: {expected: number|null; observed: number; verified: boolean}; ID: {expected: number|null; observed: number; verified: boolean} };
  limitations: string[];
}
export type Baseline = 'base'|'mfn'|'gsp'|'applied'|'mfn2023';
