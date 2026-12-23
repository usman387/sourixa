'use client';

import React, { useState, useEffect } from 'react';
import { Buyer, Factory, PurchaseOrder, CommercialInvoice } from '@/lib/types';
import { fmtDate, qty, cq } from '@/lib/utils';

interface CommercialInvoiceModuleProps {
  pos: PurchaseOrder[];
  buyers: Buyer[];
  factories: Factory[];
  selectedPO: string;
  onSelectPO: (poNo: string) => void;
  ciMap: Record<string, CommercialInvoice>;
  onSaveCI: (poNo: string, ci: CommercialInvoice) => void;
  onDeleteCI: (poNo: string) => void;
}

const fmtQty = (n: number | string | undefined | null): string => {
  const num = typeof n === 'string' ? parseFloat(n) : n;
  return Math.round(num || 0).toLocaleString('en-US');
};

const fmtMoney = (n: number | string | undefined | null): string => {
  const num = typeof n === 'string' ? parseFloat(n) : n;
  return (num || 0).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });
};

const DEFAULT_SELLER_TEXT =
  'Sourix Sourcing Private Limited\nAddress: [Enter Full Office Address]\nLahore, Pakistan';

function numberToWords(num: number): string {
  if (!isFinite(num) || num <= 0) return 'Zero';
  const ones = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine',
    'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
  const tens = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];
  const scales = ['', 'Thousand', 'Million', 'Billion'];

  const convertChunk = (n: number): string => {
    if (n === 0) return '';
    if (n < 20) return ones[n];
    if (n < 100) return tens[Math.floor(n / 10)] + (n % 10 ? ' ' + ones[n % 10] : '');
    return ones[Math.floor(n / 100)] + ' Hundred' + (n % 100 ? ' ' + convertChunk(n % 100) : '');
  };

  const whole = Math.floor(num);
  const cents = Math.round((num - whole) * 100);

  let w = whole;
  let scaleIdx = 0;
  const parts: string[] = [];
  while (w > 0) {
    const chunk = w % 1000;
    if (chunk > 0) {
      parts.unshift(convertChunk(chunk) + (scales[scaleIdx] ? ' ' + scales[scaleIdx] : ''));
    }
    w = Math.floor(w / 1000);
    scaleIdx++;
  }

  let result = parts.join(' ').trim() || 'Zero';
  if (cents > 0) {
    result += ` and ${convertChunk(cents)} Cents`;
  }
  return result;
}

function escHtml(str?: string | null): string {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

async function getLogoDataUri(): Promise<string> {
  if (typeof window === 'undefined') return '';
  const liveUrl = `${window.location.origin}/logo.png`;
  // Google Sheets strips base64 data URIs when importing .xls HTML; keep live HTTPS URL in production
  if (window.location.protocol === 'https:' && !window.location.hostname.includes('localhost')) {
    return liveUrl;
  }
  try {
    const res = await fetch('/logo.png');
    if (!res.ok) return liveUrl;
    const blob = await res.blob();
    return await new Promise<string>((resolve) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(typeof reader.result === 'string' ? reader.result : liveUrl);
      reader.onerror = () => resolve(liveUrl);
      reader.readAsDataURL(blob);
    });
  } catch {
    return liveUrl;
  }
}

function DMYDateInput({
  value,
  onChange,
  compact = false,
  showPrintValue = true
}: {
  value?: string;
  onChange: (val: string) => void;
  compact?: boolean;
  showPrintValue?: boolean;
}) {
  const inputRef = React.useRef<HTMLInputElement>(null);
  const openPicker = () => {
    const el = inputRef.current;
    if (!el) return;
    if (typeof (el as HTMLInputElement & { showPicker?: () => void }).showPicker === 'function') {
      try {
        (el as HTMLInputElement & { showPicker: () => void }).showPicker();
        return;
      } catch {
        // Fallback below
      }
    }
    el.focus();
    el.click();
  };

  return (
    <>
      <div
        className="np"
        onClick={openPicker}
        style={{
          position: 'relative',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          border: '1px solid #d1d5db',
          borderRadius: '6px',
          padding: compact ? '3px 8px' : '6px 10px',
          background: '#f8fafc',
          cursor: 'pointer',
          minHeight: compact ? '28px' : '34px',
          fontSize: compact ? '11px' : '13px',
          color: value ? '#111827' : '#6b7280',
          width: '100%'
        }}
      >
        <span>{value ? fmtDate(value) : 'dd/mm/yyyy'}</span>
        <span style={{ fontSize: compact ? '11px' : '13px', opacity: 0.75, pointerEvents: 'none' }}>📅</span>
        <input
          ref={inputRef}
          type="date"
          value={value || ''}
          onChange={e => onChange(e.target.value)}
          tabIndex={-1}
          style={{
            position: 'absolute',
            inset: 0,
            opacity: 0,
            width: '100%',
            height: '100%',
            cursor: 'pointer',
            margin: 0,
            padding: 0,
            border: 0
          }}
        />
      </div>
      {showPrintValue && (
        <span className="ci-print-only" style={{ fontSize: '11px' }}>
          {value ? fmtDate(value) : ''}
        </span>
      )}
    </>
  );
}

function buildDefaultCI(
  activePO: PurchaseOrder | undefined,
  activeBuyer: Buyer | undefined,
  activeFactory: Factory | undefined,
  poIndex: number,
  savedCI: Partial<CommercialInvoice>
): CommercialInvoice {
  return {
    no: savedCI.no || `CI-2026-${String(poIndex || 1).padStart(3, '0')}`,
    dt: savedCI.dt || new Date().toISOString().slice(0, 10),
    lc: savedCI.lc || '',
    sm: savedCI.sm || activeBuyer?.ship || 'SEA',
    dep: savedCI.dep || '',
    op: savedCI.op || 'Karachi',
    dp: savedCI.dp ?? '',
    mi: savedCI.mi || '',
    mid: savedCI.mid || '',
    ct: savedCI.ct || (activePO ? Math.ceil(qty(activePO) / 12) : 0),
    pb: savedCI.pb || 'Buyer price',
    sel: savedCI.sel || DEFAULT_SELLER_TEXT,
    shp: savedCI.shp || `${activeFactory?.name || ''}\n${activeFactory?.addr || ''}${activeFactory?.city ? `, ${activeFactory.city}` : ''}`,
    cons: savedCI.cons || `${activeBuyer?.cons || activeBuyer?.name || ''}\n${activeBuyer?.consAddr || activeBuyer?.addr || ''}`,
    pay: savedCI.pay || activeBuyer?.pterm || 'TT 60 DAYS',
    del: savedCI.del || `${activeBuyer?.inco || 'FOB'}`,
    bb: savedCI.bb || activeFactory?.benef || activeFactory?.name || '',
    bn: savedCI.bn || activeFactory?.bank || '',
    ba: savedCI.ba || activeFactory?.acct || '',
    bs: savedCI.bs || activeFactory?.swift || '',
    sq: savedCI.sq || {},
    hs: savedCI.hs ?? '',
    disc: savedCI.disc || 0,
    asd: savedCI.asd || ''
  };
}

function splitLC(lc?: string): { no: string; date: string } {
  const raw = (lc || '').trim();
  if (!raw) return { no: '', date: '' };
  const dmyMatch = raw.match(/(\d{2})\/(\d{2})\/(\d{4})/);
  if (dmyMatch) {
    const iso = `${dmyMatch[3]}-${dmyMatch[2]}-${dmyMatch[1]}`;
    const noPart = raw.replace(dmyMatch[0], '').replace(/[-–|,\s]+$/, '').replace(/^[-–|,\s]+/, '').trim();
    return { no: noPart, date: iso };
  }
  const isoMatch = raw.match(/(\d{4})-(\d{2})-(\d{2})/);
  if (isoMatch) {
    const noPart = raw.replace(isoMatch[0], '').replace(/[-–|,\s]+$/, '').replace(/^[-–|,\s]+/, '').trim();
    return { no: noPart, date: isoMatch[0] };
  }
  return { no: raw, date: '' };
}

export default function CommercialInvoiceModule({
  pos,
  buyers,
  factories,
  selectedPO,
  onSelectPO,
  ciMap,
  onSaveCI,
  onDeleteCI
}: CommercialInvoiceModuleProps) {
  const activePO = pos.find(p => p.no === selectedPO) || pos[0];
  const activeBuyer = buyers.find(b => b.id === activePO?.b) || buyers[0];
  const activeFactory = factories.find(f => f.id === activePO?.f) || factories[0];
  const poIndex = pos.findIndex(p => p.no === activePO?.no) + 1;

  const savedCI: Partial<CommercialInvoice> = (activePO ? ciMap[activePO.no] : null) || {};

  const [form, setForm] = useState<CommercialInvoice>(() =>
    buildDefaultCI(activePO, activeBuyer, activeFactory, poIndex, savedCI)
  );
  const [originCountry, setOriginCountry] = useState<string>('Pakistan');
  const [showSaved, setShowSaved] = useState<boolean>(false);
  const initialLC = splitLC(savedCI.lc);
  const [lcNo, setLcNo] = useState<string>(initialLC.no);
  const [lcDate, setLcDate] = useState<string>(initialLC.date);

  const updateLC = (nextNo: string, nextDate: string) => {
    setLcNo(nextNo);
    setLcDate(nextDate);
    const combined = [nextNo.trim(), nextDate ? fmtDate(nextDate) : ''].filter(Boolean).join(' - ');
    setForm(prev => ({ ...prev, lc: combined }));
  };

  useEffect(() => {
    if (!activePO) return;
    const saved: Partial<CommercialInvoice> = ciMap[activePO.no] || {};
    setForm(buildDefaultCI(activePO, activeBuyer, activeFactory, poIndex, saved));
    const parsed = splitLC(saved.lc);
    setLcNo(parsed.no);
    setLcDate(parsed.date);
  }, [activePO?.no, ciMap]);

  if (!activePO) return <div>No PO available.</div>;

  const cs = Object.keys(activePO.cells || {});
  const unitPrice = form.pb === 'Factory price' ? activePO.fp : activePO.bp;
  const fabricDetail = [activePO.fc, activePO.fn, activePO.fk, activePO.fg ? (/\b(GSM|OZ)\b/i.test(activePO.fg) ? activePO.fg : `${activePO.fg} GSM`) : '']
    .filter(Boolean)
    .join(' · ');

  const getShipQty = (colour: string) => {
    if (form.sq && form.sq[colour] !== undefined) {
      return Number(form.sq[colour]) || 0;
    }
    return cq(activePO, colour);
  };

  const handleShipQtyChange = (colour: string, valNum: number) => {
    setForm(prev => ({
      ...prev,
      sq: {
        ...(prev.sq || {}),
        [colour]: Math.max(0, valNum)
      }
    }));
  };

  const totalShipQty = cs.reduce((acc, c) => acc + getShipQty(c), 0);
  const grossAmount = totalShipQty * unitPrice;
  const discountVal = (grossAmount * (Number(form.disc) || 0)) / 100;
  const netAmount = grossAmount - discountVal;
  const amountWords = `${activePO.cur} ${numberToWords(netAmount)} only.`;
  const trimmedHS = (form.hs || '').trim();
  const trimmedDP = (form.dp || '').trim();

  const savedEntries = Object.entries(ciMap || {}).map(([poNo, ci]) => {
    const po = pos.find(p => p.no === poNo);
    const buyer = buyers.find(b => b.id === po?.b);
    const csList = po ? Object.keys(po.cells || {}) : [];
    const totalQ = po
      ? csList.reduce((acc, c) => acc + (ci.sq && ci.sq[c] !== undefined ? Number(ci.sq[c]) || 0 : cq(po, c)), 0)
      : 0;
    const up = po ? (ci.pb === 'Factory price' ? po.fp : po.bp) : 0;
    const gross = totalQ * up;
    const net = gross - (gross * (Number(ci.disc) || 0)) / 100;
    return { poNo, ci, po, buyer, totalQ, net };
  });

  const handleSave = () => {
    onSaveCI(activePO.no, form);
    alert('Commercial Invoice saved successfully!');
  };

  const handleDownloadExcel = async () => {
    const logoSrc = await getLogoDataUri();

    const goodsRowsHtml = cs.map((c, idx) => {
      const sQ = getShipQty(c);
      const lineAmt = sQ * unitPrice;
      const descLines = [
        `<b>Article:</b> ${escHtml(activePO.style)} &nbsp; <b>Order No.:</b> ${escHtml(activePO.no)}`,
        activePO.desc ? `<b>${escHtml(activePO.desc)}</b>` : '',
        fabricDetail ? escHtml(fabricDetail) : ''
      ].filter(Boolean).join('<br/>');
      return `
        <tr height="34" style="height:34px;">
          ${idx === 0 ? `<td width="115" rowspan="${cs.length}" style="width:115px;border-left:1px solid #000;border-right:1px solid #000;padding:4px 5px;vertical-align:top;white-space:normal;">${escHtml(activeBuyer?.name || activeBuyer?.brand || 'SOURIX')}</td>` : ''}
          ${idx === 0 ? `<td width="300" rowspan="${cs.length}" style="width:300px;border-right:1px solid #000;padding:4px 6px;vertical-align:top;white-space:normal;word-wrap:break-word;">${descLines}</td>` : ''}
          <td width="105" style="width:105px;border-right:1px solid #000;padding:4px 5px;vertical-align:middle;white-space:normal;">${escHtml(c)}</td>
          <td width="95" style="width:95px;border-right:1px solid #000;padding:4px 5px;text-align:right;vertical-align:bottom;">${fmtQty(sQ)}</td>
          <td width="80" style="width:80px;border-right:1px solid #000;padding:4px 5px;text-align:right;vertical-align:bottom;mso-number-format:'0\.00';">${fmtMoney(unitPrice)}</td>
          <td width="155" style="width:155px;border-right:1px solid #000;padding:4px 5px;text-align:right;vertical-align:bottom;">${escHtml(activePO.cur)} ${fmtMoney(lineAmt)}</td>
        </tr>`;
    }).join('');

    const discountRowHtml = (Number(form.disc) || 0) > 0 ? `
      <tr>
        <td style="border:1px solid #000;padding:3px 5px;"></td>
        <td colspan="2" style="border:1px solid #000;padding:3px 5px;text-align:right;">Discount (${form.disc}%)</td>
        <td style="border:1px solid #000;padding:3px 5px;"></td>
        <td style="border:1px solid #000;padding:3px 5px;"></td>
        <td style="border:1px solid #000;padding:3px 5px;text-align:right;">- ${escHtml(activePO.cur)} ${fmtMoney(discountVal)}</td>
      </tr>` : '';

    const html = `
<html xmlns:o="urn:schemas-microsoft-com:office:office"
      xmlns:x="urn:schemas-microsoft-com:office:excel"
      xmlns="http://www.w3.org/TR/REC-html40">
<head>
  <meta charset="utf-8" />
  <!--[if gte mso 9]><xml>
    <x:ExcelWorkbook>
      <x:ExcelWorksheets>
        <x:ExcelWorksheet>
          <x:Name>Inv_TT</x:Name>
          <x:WorksheetOptions>
            <x:DisplayGridlines/>
            <x:FitToPage/>
            <x:Print>
              <x:FitWidth>1</x:FitWidth>
              <x:FitHeight>1</x:FitHeight>
              <x:ValidPrinterInfo/>
              <x:PaperSizeIndex>9</x:PaperSizeIndex>
              <x:HorizontalResolution>300</x:HorizontalResolution>
              <x:VerticalResolution>300</x:VerticalResolution>
            </x:Print>
            <x:PageSetup>
              <x:Layout x:Orientation="Portrait"/>
              <x:PageMargins x:Bottom="0.25" x:Left="0.25" x:Right="0.25" x:Top="0.25"/>
            </x:PageSetup>
          </x:WorksheetOptions>
        </x:ExcelWorksheet>
      </x:ExcelWorksheets>
    </x:ExcelWorkbook>
  </xml><![endif]-->
  <style>
    @page { size: A4 portrait; margin: 0.25in; mso-page-orientation: portrait; }
    body { font-family: Calibri, Arial, sans-serif; font-size: 9pt; color: #000; margin: 0; padding: 0; }
    table { border-collapse: collapse; width: 850px; table-layout: fixed; }
    td, th { font-family: Calibri, Arial, sans-serif; font-size: 9pt; vertical-align: top; white-space: normal; word-wrap: break-word; overflow-wrap: break-word; }
    .hdr { font-size: 14pt; font-weight: bold; text-align: center; color: #0b2455; }
    .co { font-size: 15pt; font-weight: bold; color: #0b2455; text-align: center; vertical-align: middle; }
    .lbl { font-weight: bold; font-size: 8.5pt; white-space: normal; word-wrap: break-word; }
    .box { border: 1px solid #000; padding: 4px 5px; white-space: normal; }
    .pre { white-space: pre-wrap; }
  </style>
</head>
<body>
  <table>
    <colgroup>
      <col style="width:115px;" />
      <col style="width:300px;" />
      <col style="width:105px;" />
      <col style="width:95px;" />
      <col style="width:80px;" />
      <col style="width:155px;" />
    </colgroup>
    <tr style="height:52px;">
      <td style="padding:4px;border-bottom:2px solid #0b2455;vertical-align:middle;height:52px;">
        ${logoSrc ? `<img src="${logoSrc}" width="108" height="42" style="display:block;" alt="Sourix Logo" />` : ''}
      </td>
      <td colspan="5" class="co" style="padding:4px;border-bottom:2px solid #0b2455;height:52px;">
        Sourix Sourcing Private Limited
      </td>
    </tr>
    <tr>
      <td colspan="5" class="hdr" style="padding:6px 4px 4px 4px;">COMMERCIAL INVOICE</td>
      <td style="text-align:right;vertical-align:bottom;font-size:8.5pt;padding:4px;">1 of 1</td>
    </tr>
    <tr>
      <td colspan="3" rowspan="2" class="box">
        <div class="lbl">Seller</div>
        <div class="pre">${escHtml(form.sel || DEFAULT_SELLER_TEXT).replace(/\n/g, '<br/>')}</div>
      </td>
      <td colspan="2" class="box">
        <div class="lbl">Invoice No. &amp; Date</div>
        <div>${escHtml(form.no || '')}</div>
      </td>
      <td class="box">
        <div class="lbl">Date</div>
        <div>${escHtml(fmtDate(form.dt))}</div>
      </td>
    </tr>
    <tr>
      <td colspan="2" class="box">
        ${(form.lc || '').trim() ? `<div class="lbl">LC No. &amp; Date of Issue</div><div>${escHtml(form.lc)}</div>` : ''}
      </td>
      <td width="155" class="box" style="width:155px;white-space:normal;">
        <div class="lbl">Country of Origin / manufacturer</div>
        <div>${escHtml(originCountry)}</div>
      </td>
    </tr>
    <tr>
      <td colspan="3" class="box">
        <div class="lbl">Shipper/Exporter</div>
        <div class="pre">${escHtml(form.shp || '').replace(/\n/g, '<br/>')}</div>
      </td>
      <td colspan="3" class="box">
        <div><b>Payment Term:</b> &nbsp; ${escHtml(form.pay || '')}</div>
        <div><b>Delivery Term:</b> &nbsp; ${escHtml(form.del || '')}</div>
      </td>
    </tr>
    <tr>
      <td colspan="3" class="box" style="padding:0;">
        <table style="width:100%;border-collapse:collapse;">
          <tr>
            <td style="width:50%;border-right:1px solid #000;padding:4px 5px;vertical-align:top;">
              <div class="lbl">Sold on Account &amp; Risk of</div>
              <div><b>${escHtml(activeBuyer?.name || '')}</b></div>
              <div>${escHtml(activeBuyer?.addr || '')}</div>
              <div>${escHtml(activeBuyer?.country || '')}</div>
            </td>
            <td style="width:50%;padding:4px 5px;vertical-align:top;">
              <div class="lbl">Consignee</div>
              <div class="pre">${escHtml(form.cons || '').replace(/\n/g, '<br/>')}</div>
            </td>
          </tr>
        </table>
      </td>
      <td colspan="3" class="box">
        <div class="lbl">Shipment Details</div>
        <div><b>Shipment Mode:</b> &nbsp; ${escHtml(form.sm || '')}</div>
        ${form.dep ? `<div><b>Departure Date:</b> &nbsp; ${escHtml(fmtDate(form.dep))}</div>` : ''}
        ${(form.op || '').trim() ? `<div><b>Origin Port:</b> &nbsp; ${escHtml(form.op)}</div>` : ''}
        ${trimmedDP ? `<div><b>Destination Port:</b> &nbsp; ${escHtml(trimmedDP)}</div>` : ''}
        ${trimmedHS ? `<div><b>HS Code:</b> &nbsp; ${escHtml(trimmedHS)}</div>` : ''}
      </td>
    </tr>
    <tr>
      <td colspan="6" class="box">
        ${((form.mi || '').trim() || (form.mid || '').trim()) ? `<div>${(form.mi || '').trim() ? `<b>Manufacturer Invoice No.:</b> ${escHtml(form.mi)} &nbsp;&nbsp;&nbsp;&nbsp; ` : ''}${(form.mid || '').trim() ? `<b>Manufacturer MID No.:</b> ${escHtml(form.mid)}` : ''}</div>` : ''}
        <div style="border-top:1px solid #000;margin-top:4px;padding-top:3px;">
          <div class="lbl">Remit To</div>
          <div><b>Beneficiary:</b> ${escHtml(form.bb || '')} &nbsp;&nbsp; <b>Bank:</b> ${escHtml(form.bn || '')}</div>
          <div><b>Account No.:</b> ${escHtml(form.ba || '')} &nbsp;&nbsp; <b>Swift Code:</b> ${escHtml(form.bs || '')}</div>
        </div>
      </td>
    </tr>
    <tr>
      <td colspan="6" class="box" style="font-weight:bold;background:#f4f4f4;">Shipment Details</td>
    </tr>
    <tr>
      <th class="box" style="text-align:left;">Shipping Mark</th>
      <th width="300" class="box" style="width:300px;text-align:left;white-space:normal;">Description of Goods</th>
      <th class="box" style="text-align:left;">Colour</th>
      <th class="box" style="text-align:right;">Quantity (Pcs.)</th>
      <th class="box" style="text-align:right;">Unit Price</th>
      <th class="box" style="text-align:right;">Amount</th>
    </tr>
    ${goodsRowsHtml}
    <tr>
      <td style="border:1px solid #000;padding:3px 5px;"></td>
      <td colspan="2" style="border:1px solid #000;padding:3px 5px;text-align:right;font-weight:bold;">Sub Total</td>
      <td style="border:1px solid #000;padding:3px 5px;text-align:right;font-weight:bold;">${fmtQty(totalShipQty)}</td>
      <td style="border:1px solid #000;padding:3px 5px;"></td>
      <td style="border:1px solid #000;padding:3px 5px;text-align:right;font-weight:bold;">${escHtml(activePO.cur)} ${fmtMoney(grossAmount)}</td>
    </tr>
    <tr>
      <td style="border:1px solid #000;padding:3px 5px;font-weight:bold;">Total Carton : ${fmtQty(form.ct || 0)}</td>
      <td colspan="2" style="border:1px solid #000;padding:3px 5px;text-align:right;font-weight:bold;">Total</td>
      <td style="border:1px solid #000;padding:3px 5px;text-align:right;font-weight:bold;">${fmtQty(totalShipQty)}</td>
      <td style="border:1px solid #000;padding:3px 5px;"></td>
      <td style="border:1px solid #000;padding:3px 5px;text-align:right;font-weight:bold;">${escHtml(activePO.cur)} ${fmtMoney(grossAmount)}</td>
    </tr>
    ${discountRowHtml}
    <tr>
      <td style="border:1px solid #000;padding:3px 5px;"></td>
      <td colspan="2" style="border:1px solid #000;padding:3px 5px;text-align:right;font-weight:bold;">Gross Amount</td>
      <td style="border:1px solid #000;padding:3px 5px;"></td>
      <td style="border:1px solid #000;padding:3px 5px;"></td>
      <td style="border:1px solid #000;padding:3px 5px;text-align:right;font-weight:bold;">${escHtml(activePO.cur)} ${fmtMoney(netAmount)}</td>
    </tr>
    <tr>
      <td colspan="6" class="box"><b>Amount in Words :</b> &nbsp; ${escHtml(amountWords)}</td>
    </tr>
    <tr>
      <td colspan="6" class="box">
        <div><b>Document Conditions:</b></div>
        <div>The goods supplied under this Invoice remain the property of the seller until the full payment of the invoice amount is credited into our bank account.</div>
      </td>
    </tr>
    <tr>
      <td colspan="3" style="padding:26px 8px 4px 8px;border:none;">
        ___________________________________<br/>
        <b>Authorised Signature - Sourix Sourcing</b><br/>
        <span style="font-size:8pt;color:#555;">Seal &amp; Signature</span>
      </td>
      <td colspan="3" style="padding:26px 8px 4px 8px;border:none;text-align:right;">
        ___________________________________<br/>
        <b>Date &amp; Stamp</b><br/>
        <span style="font-size:8pt;color:#555;">Customs / Bank Endorsement</span>
      </td>
    </tr>
  </table>
</body>
</html>`;

    const blob = new Blob(['\ufeff', html], { type: 'application/vnd.ms-excel;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Commercial_Invoice_${(form.no || activePO.no).replace(/[^a-zA-Z0-9_-]/g, '_')}.xls`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const boxCell: React.CSSProperties = {
    border: '1px solid #2b3445',
    padding: '5px 7px',
    verticalAlign: 'top'
  };

  const lblStyle: React.CSSProperties = {
    fontWeight: 700,
    fontSize: '11px',
    marginBottom: '2px',
    display: 'block'
  };

  return (
    <div>
      <style>{`
        .ci-print-only, .ci-print-inline { display: none; }
        @media print {
          .ci-print-only { display: block !important; }
          .ci-print-inline { display: inline !important; }
          .ci-doc-table td, .ci-doc-table th { padding: 4px 6px !important; font-size: 10.5px !important; }
        }
      `}</style>

      <div className="np" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px', flexWrap: 'wrap', gap: '8px' }}>
        <h2>Commercial Invoice (CI)</h2>
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          <button onClick={() => setShowSaved(prev => !prev)}>
            {showSaved ? '✕ Close Saved Invoices' : `📋 Saved Invoices (${savedEntries.length})`}
          </button>
          <button className="s" onClick={handleSave}>
            💾 Save Invoice
          </button>
          <button onClick={handleDownloadExcel}>
            📥 Download Excel
          </button>
          <button onClick={() => window.print()}>
            🖨️ Print / Save PDF
          </button>
        </div>
      </div>

      <div className="np" style={{ display: 'flex', gap: '12px', alignItems: 'center', marginBottom: '14px', flexWrap: 'wrap' }}>
        <label style={{ maxWidth: '280px' }}>
          Select PO:
          <select value={selectedPO} onChange={e => onSelectPO(e.target.value)}>
            {pos.map(p => (
              <option key={p.no} value={p.no}>
                {p.no} - {p.style}
              </option>
            ))}
          </select>
        </label>

        <label style={{ width: '190px' }}>
          Price Basis:
          <select
            value={form.pb || 'Buyer price'}
            onChange={e => setForm({ ...form, pb: e.target.value as 'Buyer price' | 'Factory price' })}
          >
            <option value="Buyer price">Buyer Price ({activePO.cur} {fmtMoney(activePO.bp)})</option>
            <option value="Factory price">Factory Price ({activePO.cur} {fmtMoney(activePO.fp)})</option>
          </select>
        </label>

        <label style={{ width: '165px' }}>
          Actual Ship Date:
          <DMYDateInput
            value={form.asd || ''}
            onChange={v => setForm({ ...form, asd: v })}
            showPrintValue={false}
          />
        </label>

        <label style={{ width: '110px' }}>
          Discount %:
          <input
            type="number"
            step="0.1"
            value={form.disc !== undefined ? form.disc : 0}
            onChange={e => setForm({ ...form, disc: parseFloat(e.target.value) || 0 })}
          />
        </label>

      </div>

      {showSaved && (
        <div className="np card" style={{ marginBottom: '16px', padding: '14px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
            <h3 style={{ margin: 0 }}>Saved Commercial Invoices ({savedEntries.length})</h3>
          </div>
          {savedEntries.length === 0 ? (
            <p style={{ margin: 0, opacity: 0.75 }}>Abhi koi Commercial Invoice save nahi hui hai.</p>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table className="qdt" style={{ marginTop: 0 }}>
                <thead>
                  <tr>
                    <th>Invoice No.</th>
                    <th>PO No.</th>
                    <th>Style</th>
                    <th>Buyer</th>
                    <th>Invoice Date</th>
                    <th>Actual Ship Date</th>
                    <th style={{ textAlign: 'right' }}>Ship Qty</th>
                    <th style={{ textAlign: 'right' }}>Net Amount</th>
                    <th style={{ textAlign: 'center' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {savedEntries.map(({ poNo, ci, po, buyer, totalQ, net }) => (
                    <tr key={poNo} style={poNo === activePO.no ? { background: 'rgba(197,154,46,0.12)' } : undefined}>
                      <td><b>{ci.no}</b></td>
                      <td>{poNo}</td>
                      <td>{po?.style || '—'}</td>
                      <td>{buyer?.name || '—'}</td>
                      <td>{fmtDate(ci.dt)}</td>
                      <td>{ci.asd ? fmtDate(ci.asd) : '—'}</td>
                      <td style={{ textAlign: 'right' }}>{fmtQty(totalQ)} pcs</td>
                      <td style={{ textAlign: 'right' }}><b>{po?.cur || 'USD'} {fmtMoney(net)}</b></td>
                      <td style={{ textAlign: 'center', whiteSpace: 'nowrap' }}>
                        <button
                          className="s"
                          style={{ marginRight: '6px', padding: '4px 10px', fontSize: '12px' }}
                          onClick={() => {
                            onSelectPO(poNo);
                            setShowSaved(false);
                          }}
                        >
                          👁️ View
                        </button>
                        <button
                          style={{ padding: '4px 10px', fontSize: '12px' }}
                          onClick={() => {
                            if (confirm(`Delete saved invoice ${ci.no} (${poNo})?`)) {
                              onDeleteCI(poNo);
                            }
                          }}
                        >
                          🗑️ Delete
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Document matching 6602 Velocity.xlsx Commercial Invoice format */}
      <div className="doc pdoc">
        <div className="lh">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo.png" alt="Sourix Logo" loading="eager" />
          <b>Sourix Sourcing Private Limited</b>
        </div>

        <div className="cqa">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: '6px' }}>
            <div style={{ width: '60px' }} />
            <div style={{ fontSize: '18px', fontWeight: 800, letterSpacing: '0.6px', textAlign: 'center' }}>
              COMMERCIAL INVOICE
            </div>
            <div style={{ width: '60px', textAlign: 'right', fontSize: '11px' }}>1 of 1</div>
          </div>

          <table className="ci-doc-table" style={{ width: '100%', borderCollapse: 'collapse', fontSize: '11px' }}>
            <tbody>
              {/* Row 1: Seller (rowSpan 2) | Invoice No. & Date | Date */}
              <tr>
                <td style={{ ...boxCell, width: '48%' }} colSpan={2} rowSpan={2}>
                  <span style={lblStyle}>Seller (Name &amp; Address)</span>
                  <textarea
                    className="np"
                    rows={4}
                    style={{ width: '100%', fontSize: '11px' }}
                    placeholder={'Sourix Sourcing Private Limited\nFull Office Address\nLahore, Pakistan\nPhone / Email'}
                    value={form.sel || ''}
                    onChange={e => setForm({ ...form, sel: e.target.value })}
                  />
                  <div className="ci-print-only" style={{ whiteSpace: 'pre-line', lineHeight: 1.45 }}>
                    {(form.sel || DEFAULT_SELLER_TEXT).trim()}
                  </div>
                </td>
                <td style={{ ...boxCell, width: '28%' }}>
                  <span style={lblStyle}>Invoice No. &amp; Date</span>
                  <input
                    style={{ width: '100%', fontSize: '11px' }}
                    value={form.no || ''}
                    onChange={e => setForm({ ...form, no: e.target.value })}
                  />
                </td>
                <td style={{ ...boxCell, width: '24%' }}>
                  <span style={lblStyle}>Date</span>
                  <DMYDateInput
                    compact
                    value={form.dt || ''}
                    onChange={v => setForm({ ...form, dt: v })}
                  />
                </td>
              </tr>

              {/* Row 2: LC No. & Date of Issue | Country of Origin / manufacturer */}
              <tr>
                <td style={boxCell}>
                  <span className={(form.lc || '').trim() ? '' : 'np'} style={lblStyle}>LC No. &amp; Date of Issue</span>
                  <div className="np" style={{ display: 'grid', gridTemplateColumns: '1fr 125px', gap: '4px', alignItems: 'center' }}>
                    <input
                      style={{ width: '100%', fontSize: '11px' }}
                      placeholder="LC No."
                      value={lcNo}
                      onChange={e => updateLC(e.target.value, lcDate)}
                    />
                    <DMYDateInput
                      compact
                      value={lcDate}
                      onChange={v => updateLC(lcNo, v)}
                      showPrintValue={false}
                    />
                  </div>
                  {(form.lc || '').trim() && (
                    <div className="ci-print-only" style={{ fontSize: '11px' }}>
                      {form.lc}
                    </div>
                  )}
                </td>
                <td style={boxCell}>
                  <span style={lblStyle}>Country of Origin / manufacturer</span>
                  <input
                    style={{ width: '100%', fontSize: '11px' }}
                    value={originCountry}
                    onChange={e => setOriginCountry(e.target.value)}
                  />
                </td>
              </tr>

              {/* Row 3: Shipper/Exporter | Payment Term & Delivery Term */}
              <tr>
                <td style={boxCell} colSpan={2}>
                  <span style={lblStyle}>Shipper/Exporter</span>
                  <textarea
                    className="np"
                    rows={3}
                    style={{ width: '100%', fontSize: '11px' }}
                    value={form.shp || ''}
                    onChange={e => setForm({ ...form, shp: e.target.value })}
                  />
                  <div className="ci-print-only" style={{ whiteSpace: 'pre-line', lineHeight: 1.45 }}>
                    {form.shp || ''}
                  </div>
                </td>
                <td style={boxCell} colSpan={2}>
                  <div style={{ display: 'grid', gridTemplateColumns: '110px 1fr', gap: '4px', alignItems: 'center', marginBottom: '4px' }}>
                    <span style={{ fontWeight: 700 }}>Payment Term</span>
                    <input
                      style={{ width: '100%', fontSize: '11px' }}
                      value={form.pay || ''}
                      onChange={e => setForm({ ...form, pay: e.target.value })}
                    />
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: '110px 1fr', gap: '4px', alignItems: 'center' }}>
                    <span style={{ fontWeight: 700 }}>Delivery Term</span>
                    <input
                      style={{ width: '100%', fontSize: '11px' }}
                      value={form.del || ''}
                      onChange={e => setForm({ ...form, del: e.target.value })}
                    />
                  </div>
                </td>
              </tr>

              {/* Row 4: Sold on Account & Risk of + Consignee | Shipment Details */}
              <tr>
                <td style={{ ...boxCell, width: '24%' }}>
                  <span style={lblStyle}>Sold on Account &amp; Risk of</span>
                  <div style={{ lineHeight: 1.4 }}>
                    <b>{activeBuyer?.name}</b>
                    {activeBuyer?.addr && <div>{activeBuyer.addr}</div>}
                    {activeBuyer?.country && <div>{activeBuyer.country}</div>}
                  </div>
                </td>
                <td style={{ ...boxCell, width: '24%' }}>
                  <span style={lblStyle}>Consignee</span>
                  <textarea
                    className="np"
                    rows={4}
                    style={{ width: '100%', fontSize: '11px' }}
                    value={form.cons || ''}
                    onChange={e => setForm({ ...form, cons: e.target.value })}
                  />
                  <div className="ci-print-only" style={{ whiteSpace: 'pre-line', lineHeight: 1.45 }}>
                    {form.cons || ''}
                  </div>
                </td>
                <td style={boxCell} colSpan={2}>
                  <span style={lblStyle}>Shipment Details</span>
                  <div style={{ display: 'grid', gridTemplateColumns: '115px 1fr', gap: '4px', alignItems: 'center', marginBottom: '3px' }}>
                    <span>Shipment Mode</span>
                    <input
                      style={{ width: '100%', fontSize: '11px' }}
                      value={form.sm || ''}
                      onChange={e => setForm({ ...form, sm: e.target.value })}
                    />
                  </div>
                  <div
                    className={(form.dep || '').trim() ? '' : 'np'}
                    style={{ display: 'grid', gridTemplateColumns: '115px 1fr', gap: '4px', alignItems: 'center', marginBottom: '3px' }}
                  >
                    <span>Departure Date</span>
                    <DMYDateInput
                      compact
                      value={form.dep || ''}
                      onChange={v => setForm({ ...form, dep: v })}
                    />
                  </div>
                  <div
                    className={(form.op || '').trim() ? '' : 'np'}
                    style={{ display: 'grid', gridTemplateColumns: '115px 1fr', gap: '4px', alignItems: 'center', marginBottom: '3px' }}
                  >
                    <span>Origin Port</span>
                    <input
                      style={{ width: '100%', fontSize: '11px' }}
                      value={form.op || ''}
                      onChange={e => setForm({ ...form, op: e.target.value })}
                    />
                  </div>
                  <div
                    className={trimmedDP ? '' : 'np'}
                    style={{ display: 'grid', gridTemplateColumns: '115px 1fr', gap: '4px', alignItems: 'center', marginBottom: '3px' }}
                  >
                    <span>Destination Port</span>
                    <input
                      style={{ width: '100%', fontSize: '11px' }}
                      placeholder="Optional"
                      value={form.dp || ''}
                      onChange={e => setForm({ ...form, dp: e.target.value })}
                    />
                  </div>
                  <div
                    className={trimmedHS ? '' : 'np'}
                    style={{ display: 'grid', gridTemplateColumns: '115px 1fr', gap: '4px', alignItems: 'center' }}
                  >
                    <span>HS Code</span>
                    <input
                      style={{ width: '100%', fontSize: '11px' }}
                      placeholder="Optional (e.g. 6204.62)"
                      value={form.hs || ''}
                      onChange={e => setForm({ ...form, hs: e.target.value })}
                    />
                  </div>
                </td>
              </tr>

              {/* Row 5: Manufacturer Invoice / MID & Remit To */}
              <tr>
                <td style={boxCell} colSpan={4}>
                  <div
                    className={((form.mi || '').trim() || (form.mid || '').trim()) ? '' : 'np'}
                    style={{ display: 'grid', gridTemplateColumns: '150px 1fr 150px 1fr', gap: '6px', alignItems: 'center', marginBottom: '4px' }}
                  >
                    <span className={(form.mi || '').trim() ? '' : 'np'} style={{ fontWeight: 700 }}>Manufacturer Invoice No.</span>
                    <input
                      className={(form.mi || '').trim() ? '' : 'np'}
                      style={{ fontSize: '11px' }}
                      value={form.mi || ''}
                      onChange={e => setForm({ ...form, mi: e.target.value })}
                    />
                    <span className={(form.mid || '').trim() ? '' : 'np'} style={{ fontWeight: 700 }}>Manufacturer MID No.</span>
                    <input
                      className={(form.mid || '').trim() ? '' : 'np'}
                      style={{ fontSize: '11px' }}
                      value={form.mid || ''}
                      onChange={e => setForm({ ...form, mid: e.target.value })}
                    />
                  </div>
                  <div style={{ borderTop: '1px solid #2b3445', paddingTop: '4px' }}>
                    <span style={lblStyle}>Remit To</span>
                    <div style={{ display: 'grid', gridTemplateColumns: '100px 1fr 100px 1fr', gap: '4px 10px', alignItems: 'center' }}>
                      <span>Beneficiary</span>
                      <input
                        style={{ fontSize: '11px' }}
                        value={form.bb || ''}
                        onChange={e => setForm({ ...form, bb: e.target.value })}
                      />
                      <span>Bank</span>
                      <input
                        style={{ fontSize: '11px' }}
                        value={form.bn || ''}
                        onChange={e => setForm({ ...form, bn: e.target.value })}
                      />
                      <span>Account No.</span>
                      <input
                        style={{ fontSize: '11px' }}
                        value={form.ba || ''}
                        onChange={e => setForm({ ...form, ba: e.target.value })}
                      />
                      <span>Swift Code</span>
                      <input
                        style={{ fontSize: '11px' }}
                        value={form.bs || ''}
                        onChange={e => setForm({ ...form, bs: e.target.value })}
                      />
                    </div>
                  </div>
                </td>
              </tr>

              {/* Row 6: Shipment Details Bar */}
              <tr>
                <td style={{ ...boxCell, fontWeight: 700 }} colSpan={4}>
                  Shipment Details
                </td>
              </tr>
            </tbody>
          </table>

          {/* Goods Table */}
          <table className="qdt ci-doc-table" style={{ marginTop: 0, borderTop: 'none', width: '100%', tableLayout: 'fixed' }}>
            <thead>
              <tr>
                <th style={{ textAlign: 'left', width: '17%' }}>Shipping Mark</th>
                <th style={{ textAlign: 'left', width: '32%' }}>Description of Goods</th>
                <th style={{ textAlign: 'left', width: '13%' }}>Colour</th>
                <th style={{ textAlign: 'right', width: '14%', paddingRight: '10px' }}>Quantity (Pcs.)</th>
                <th style={{ textAlign: 'right', width: '10%' }}>Unit Price</th>
                <th style={{ textAlign: 'right', width: '14%' }}>Amount</th>
              </tr>
            </thead>
            <tbody>
              {cs.map((x, idx) => {
                const sQ = getShipQty(x);
                return (
                  <tr key={x}>
                    {idx === 0 && (
                      <td rowSpan={cs.length} style={{ verticalAlign: 'top' }}>
                        {activeBuyer?.name || activeBuyer?.brand || 'SOURIX'}
                      </td>
                    )}
                    {idx === 0 && (
                      <td rowSpan={cs.length} style={{ verticalAlign: 'top' }}>
                        <div>
                          <b>Article:</b> {activePO.style} &nbsp;&nbsp; <b>Order No.:</b> {activePO.no}
                        </div>
                        {activePO.desc && (
                          <div>
                            <b>{activePO.desc}</b>
                          </div>
                        )}
                        {fabricDetail && <div style={{ fontSize: '10px', opacity: 0.85 }}>{fabricDetail}</div>}
                      </td>
                    )}
                    <td style={{ verticalAlign: 'middle' }}>{x}</td>
                    <td style={{ textAlign: 'right', verticalAlign: 'bottom', paddingRight: '10px' }}>
                      <input
                        className="np"
                        type="number"
                        min="0"
                        style={{ width: '88px', textAlign: 'right', display: 'inline-block', marginLeft: 'auto' }}
                        value={sQ}
                        onChange={e => handleShipQtyChange(x, parseInt(e.target.value, 10) || 0)}
                      />
                      <span className="ci-print-only">{fmtQty(sQ)}</span>
                    </td>
                    <td style={{ textAlign: 'right', verticalAlign: 'bottom' }}>
                      {fmtMoney(unitPrice)}
                    </td>
                    <td style={{ textAlign: 'right', verticalAlign: 'bottom' }}>
                      {activePO.cur} {fmtMoney(sQ * unitPrice)}
                    </td>
                  </tr>
                );
              })}

              <tr className="t">
                <td></td>
                <td colSpan={2} style={{ textAlign: 'right' }}><b>Sub Total</b></td>
                <td style={{ textAlign: 'right', paddingRight: '10px' }}><b>{fmtQty(totalShipQty)}</b></td>
                <td></td>
                <td style={{ textAlign: 'right' }}><b>{activePO.cur} {fmtMoney(grossAmount)}</b></td>
              </tr>

              <tr className="t">
                <td>
                  <b>Total Carton :</b>{' '}
                  <input
                    className="np"
                    type="number"
                    min="0"
                    style={{ width: '65px', textAlign: 'center', fontWeight: 700 }}
                    value={form.ct || 0}
                    onChange={e => setForm({ ...form, ct: parseInt(e.target.value, 10) || 0 })}
                  />
                  <span className="ci-print-inline">{fmtQty(form.ct || 0)}</span>
                </td>
                <td colSpan={2} style={{ textAlign: 'right' }}><b>Total</b></td>
                <td style={{ textAlign: 'right', paddingRight: '10px' }}><b>{fmtQty(totalShipQty)}</b></td>
                <td></td>
                <td style={{ textAlign: 'right' }}><b>{activePO.cur} {fmtMoney(grossAmount)}</b></td>
              </tr>

              {(Number(form.disc) || 0) > 0 && (
                <tr>
                  <td></td>
                  <td colSpan={2} style={{ textAlign: 'right' }}>Discount ({form.disc}%)</td>
                  <td></td>
                  <td></td>
                  <td style={{ textAlign: 'right' }}>- {activePO.cur} {fmtMoney(discountVal)}</td>
                </tr>
              )}

              <tr className="t">
                <td></td>
                <td colSpan={2} style={{ textAlign: 'right' }}><b>Gross Amount</b></td>
                <td></td>
                <td></td>
                <td style={{ textAlign: 'right' }}><b>{activePO.cur} {fmtMoney(netAmount)}</b></td>
              </tr>
            </tbody>
          </table>

          <div style={{ border: '1px solid #2b3445', borderTop: 'none', padding: '5px 7px', fontSize: '11px' }}>
            <b>Amount in Words :</b> &nbsp; {amountWords}
          </div>

          <div style={{ border: '1px solid #2b3445', borderTop: 'none', padding: '5px 7px', fontSize: '11px' }}>
            <b>Document Conditions:</b>
            <div>
              The goods supplied under this Invoice remain the property of the seller until the full payment of the invoice
              amount is credited into our bank account.
            </div>
          </div>

          <div className="qsig" style={{ marginTop: '28px' }}>
            <div>
              ___________________________________________<br />
              <strong>Authorised Signature - Sourix Sourcing</strong><br />
              <span style={{ fontSize: '10px', color: '#666' }}>Seal &amp; Signature</span>
            </div>
            <div>
              ___________________________________________<br />
              <strong>Date &amp; Stamp</strong><br />
              <span style={{ fontSize: '10px', color: '#666' }}>Customs / Bank Endorsement</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}