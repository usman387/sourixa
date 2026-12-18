import { PurchaseOrder } from './types';

export const AL = ['XXS', 'XS', 'S', 'M', 'L', 'XL', 'XXL', '3XL', '4XL'];
export function fmtDate(d?: string | null): string {
  if (!d) return '-';
  const s = String(d).trim();
  const m = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (m) return `${m[3]}/${m[2]}/${m[1]}`;
  return s;
}
export const fmt = (n: number | string | undefined | null): string => {
  const num = typeof n === 'string' ? parseFloat(n) : n;
  return (num || 0).toLocaleString(undefined, { maximumFractionDigits: 2 });
};

export const ad = (d: string, n: number): string => {
  if (!d) return '';
  const x = new Date(d);
  if (isNaN(x.getTime())) return d;
  x.setDate(x.getDate() - n);
  return x.toISOString().slice(0, 10);
};

export function sizes(r?: string): string[] {
  const raw = (r || '').toUpperCase().trim();
  if (raw.includes(',')) {
    return raw.split(',').map(x => x.trim()).filter(Boolean);
  }
  let p = raw.split(/\s+TO\s+/);
  if (p.length < 2) p = raw.split('-');
  if (p.length !== 2) return raw ? [raw] : [];

  const a = AL.indexOf(p[0].trim());
  const b = AL.indexOf(p[1].trim());
  if (a >= 0 && b >= a) return AL.slice(a, b + 1);

  const x = parseInt(p[0].trim(), 10);
  const y = parseInt(p[1].trim(), 10);
  if (!isNaN(x) && !isNaN(y) && y >= x) {
    const o: string[] = [];
    for (let i = x; i <= y; i += 2) o.push(String(i));
    return o;
  }
  return [raw];
}

export const cq = (p: PurchaseOrder, c: string): number => {
  if (!p.cells || !p.cells[c]) return 0;
  return Object.values(p.cells[c]).reduce((a, x) => a + (Number(x) || 0), 0);
};

export const qty = (p: PurchaseOrder): number => {
  if (!p.cells) return 0;
  return Object.keys(p.cells).reduce((a, c) => a + cq(p, c), 0);
};

export const val = (p: PurchaseOrder): number => {
  return qty(p) * (Number(p.bp) || 0);
};

export const earn = (p: PurchaseOrder): number => {
  const q = qty(p);
  if (p.model === 'Trading') {
    return q * (p.bp - p.fp);
  }
  const cb = p.cb || 'Buyer';
  const buyerBase = Number(p.bp) || 0;
  const supplierBase = Number(p.fp) || Number(p.bp) || 0;
  const fromBuyer = cb !== 'Supplier' ? (q * buyerBase * (Number(p.pct) || 0)) / 100 : 0;
  const supplierPct = cb === 'Supplier' ? (Number(p.pct2) || Number(p.pct) || 0) : (Number(p.pct2) || 0);
  const fromSupplier = cb !== 'Buyer' ? (q * supplierBase * supplierPct) / 100 : 0;
  return fromBuyer + fromSupplier;
};

export const MS: Array<[string, number, string]> = [
  ['PO Confirmation', 70, 'Merchandiser'],
  ['PI Approval', 65, 'Merchandiser'],
  ['Lab Dip / Colour Approval', 55, 'Merchandiser'],
  ['Fabric Booking', 50, 'Factory'],
  ['Proto / Fit Sample', 45, 'Merchandiser'],
  ['Size-set Sample', 35, 'Merchandiser'],
  ['Fabric In-house', 30, 'Factory'],
  ['PP Sample', 25, 'Merchandiser'],
  ['Cutting Start', 20, 'Factory'],
  ['Sewing Start', 16, 'Factory'],
  ['Inline Inspection', 10, 'QA'],
  ['Finishing Inline', 6, 'QA'],
  ['Final Inspection', 3, 'QA'],
  ['Ex-Factory', 0, 'Factory'],
  ['Shipping Documents', -3, 'Shipping'],
  ['ETD', -5, 'Shipping']
];

export function tst(pl: string, ac?: string): [string, string] {
  if (ac) return ['Complete', 'ok'];
  if (!pl) return ['Pending', ''];
  const diff = (new Date(pl).getTime() - Date.now()) / 864e5;
  if (diff < 0) return ['Delayed', 'er'];
  if (diff <= 3) return ['At risk', 'wn'];
  return ['On time', 'ok'];
}
export function milestonePlannedDate(p: PurchaseOrder, idx: number): string {
  const offset = MS[idx][1];
  if (idx === 0 && p.date) return p.date;
  if (!p.date || !p.fdel || offset < 0) {
    return ad(p.fdel, offset);
  }
  const start = new Date(p.date);
  const end = new Date(p.fdel);
  if (isNaN(start.getTime()) || isNaN(end.getTime())) {
    return ad(p.fdel, offset);
  }
  const totalDays = Math.round((end.getTime() - start.getTime()) / 864e5);
  if (totalDays >= 70) {
    return ad(p.fdel, offset);
  }
  if (totalDays <= 0) {
    return p.date;
  }
  // Scale milestones proportionally from PO creation date (p.date) to Ex-Factory (p.fdel)
  const progress = (70 - offset) / 70;
  const daysFromStart = Math.round(progress * totalDays);
  const d = new Date(start);
  d.setDate(d.getDate() + daysFromStart);
  return d.toISOString().slice(0, 10);
}

export function taStat(p: PurchaseOrder, taMap?: Record<number, string>) {
  const actuals = taMap || {};
  let c = 0, d = 0;
  MS.forEach((m, i) => {
    const pl = milestonePlannedDate(p, i);
    const s = tst(pl, actuals[i]);
    if (s[0] === 'Complete') c++;
    if (s[0] === 'Delayed') d++;
  });
  return { c, d };
}
// ISO 2859-1 (AQL)
const AQK: Record<number, number> = { 6.5: 3, 4: 4, 2.5: 5, 1.5: 6, 1: 7 };
const SQ = [2, 3, 5, 8, 13, 20, 32, 50, 80, 125, 200, 315, 500, 800, 1250, 2000];
const LR = [8, 15, 25, 50, 90, 150, 280, 500, 1200, 3200, 10000, 35000, 150000, 500000, 1e12];
const LV: Record<string, number[]> = {
  I:   [0, 0, 1, 2, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12],
  II:  [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14],
  III: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15]
};
const AS = [1, 2, 3, 5, 7, 10, 14, 21, 30, 44, 44, 44, 44, 44];

export function aqlp(lot: number, lv: string, a: number) {
  if (!LV[lv] || !AQK[a]) return { n: 0, ac: 0, re: 1 };
  lot = Math.max(lot, 1);
  const rIdx = LR.findIndex(r => lot <= r);
  const i = LV[lv][rIdx >= 0 ? rIdx : LR.length - 1];
  const k = AQK[a];
  const idx = i < k ? k - 1 : i;
  const ac = i < k ? 0 : AS[i - k];
  return { n: Math.min(SQ[idx], lot), ac, re: ac + 1 };
}

export const ftTxt = () => {
  return 'Sourix Sourcing Private Limited - ERP · ' + new Date().toLocaleString('en-GB', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
};
