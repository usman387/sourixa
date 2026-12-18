'use client';

import React, { useState } from 'react';
import { Buyer, Factory, PurchaseOrder, QAInspection, Employee } from '@/lib/types';
import { fmt, qty, aqlp, fmtDate } from '@/lib/utils';
import PrintLetterhead from './PrintLetterhead';

interface QAInspectionModuleProps {
  pos: PurchaseOrder[];
  buyers: Buyer[];
  factories: Factory[];
  employees: Employee[];
  selectedPO: string;
  onSelectPO: (poNo: string) => void;
  inspections: QAInspection[];
  onSaveInspection: (inspection: QAInspection) => void;
  onDeleteInspection: (index: number) => void;
}

const DEFAULT_DEFECTS = [
  'QC103 - Hole Pining',
  'QC115 - Stain Mark',
  'QC118 - Fabric Damage',
  'QC201 - Poor Repair',
  'QC203 - Untrimmed Thread',
  'QC206 - Skipped Stitch',
  'QC209 - Seam Slippage',
  'QC210 - Grinning at Back',
  'QC228 - Poor Pressing'
];

const DEFAULT_GROUPS = [
  {
    n: 'Accessories & Cutting',
    it: [
      { n: 'Print / Embroidery', v: 'Good' },
      { n: 'Colour Combo / Shading', v: 'Good' },
      { n: 'Trims & Labels Match', v: 'Good' },
      { n: 'Fabric Flaws / Lot Check', v: 'Good' },
      { n: 'Stripe / Plaid Match', v: 'Good' },
      { n: 'Panel Check & Grainline', v: 'Good' }
    ]
  },
  {
    n: 'Sewing / Construction',
    it: [
      { n: 'Threads & Seams Strength', v: 'Good' },
      { n: 'Stitching Tension / SPI', v: 'Good' },
      { n: 'Shape & Symmetrical Alignment', v: 'Good' },
      { n: 'Button & Buttonhole Quality', v: 'Good' },
      { n: 'Bartacking & Reinforcements', v: 'Good' },
      { n: 'Zipper Smoothness & Pull', v: 'Good' }
    ]
  },
  {
    n: 'Finishing & Packing',
    it: [
      { n: 'Washing / Handfeel', v: 'Good' },
      { n: 'Cleaning & Untrimmed Threads', v: 'Good' },
      { n: 'Pressing & Ironing Quality', v: 'Good' },
      { n: 'Folding, Polybag & Hangtag', v: 'Good' },
      { n: 'Carton Quality, Barcode & Marking', v: 'Good' }
    ]
  }
];

export default function QAInspectionModule({
  pos,
  buyers,
  factories,
  employees,
  selectedPO,
  onSelectPO,
  inspections,
  onSaveInspection,
  onDeleteInspection
}: QAInspectionModuleProps) {
  const activePO = pos.find(p => p.no === selectedPO) || pos[0];
  const activeBuyer = buyers.find(b => b.id === activePO?.b) || buyers[0];
  const activeFactory = factories.find(f => f.id === activePO?.f) || factories[0];

  const [activeTab, setActiveTab] = useState<'form' | 'list'>('form');
  const [newChecklistInputs, setNewChecklistInputs] = useState<Record<number, string>>({});
  const [newDefectName, setNewDefectName] = useState('');
  const [specTables, setSpecTables] = useState<Record<number, string[][]>>({});

  // Pure-browser XLSX/CSV parser (zero external packages) for Spec Sheet preview
  const parseSpreadsheetForPreview = async (dataUrl: string, fileName: string, targetIdx: number) => {
    try {
      if (/\.csv$/i.test(fileName) || dataUrl.startsWith('data:text/csv')) {
        const base64 = dataUrl.split(',')[1] || '';
        const text = atob(base64);
        const rows = text.split(/\r?\n/).filter(Boolean).slice(0, 60).map(r => r.split(','));
        setSpecTables(prev => ({ ...prev, [targetIdx]: rows }));
        return;
      }
      if (/\.xlsx$/i.test(fileName) || dataUrl.includes('spreadsheetml.sheet')) {
        const base64 = dataUrl.split(',')[1] || '';
        const bin = atob(base64);
        const bytes = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
        const view = new DataView(bytes.buffer);
        const filesMap: Record<string, Uint8Array> = {};
        let offset = 0;
        while (offset + 30 <= bytes.length) {
          if (view.getUint32(offset, true) !== 0x04034b50) break;
          const compMethod = view.getUint16(offset + 8, true);
          const compSize = view.getUint32(offset + 18, true);
          const nameLen = view.getUint16(offset + 26, true);
          const extraLen = view.getUint16(offset + 28, true);
          const name = new TextDecoder().decode(bytes.slice(offset + 30, offset + 30 + nameLen));
          const dataStart = offset + 30 + nameLen + extraLen;
          const rawData = bytes.slice(dataStart, dataStart + compSize);
          if (compMethod === 0) {
            filesMap[name] = rawData;
          } else if (compMethod === 8 && typeof (globalThis as any).DecompressionStream !== 'undefined') {
            const DS = (globalThis as any).DecompressionStream;
            const ds = new DS('deflate-raw');
            const writer = ds.writable.getWriter();
            writer.write(rawData);
            writer.close();
            const buf = await new Response(ds.readable).arrayBuffer();
            filesMap[name] = new Uint8Array(buf);
          }
          offset = dataStart + compSize;
        }
        const sharedStrings: string[] = [];
        if (filesMap['xl/sharedStrings.xml']) {
          const xml = new TextDecoder().decode(filesMap['xl/sharedStrings.xml']);
          const doc = new DOMParser().parseFromString(xml, 'text/xml');
          Array.from(doc.getElementsByTagName('si')).forEach(si => {
            sharedStrings.push(si.textContent || '');
          });
        }
        const sheetKey = Object.keys(filesMap).find(k => /^xl\/worksheets\/sheet1\.xml$/i.test(k)) ||
          Object.keys(filesMap).find(k => /^xl\/worksheets\/sheet\d+\.xml$/i.test(k));
        if (sheetKey) {
          const xml = new TextDecoder().decode(filesMap[sheetKey]);
          const doc = new DOMParser().parseFromString(xml, 'text/xml');
          const rows: string[][] = [];
          Array.from(doc.getElementsByTagName('row')).slice(0, 60).forEach(rowEl => {
            const rowVals: string[] = [];
            Array.from(rowEl.getElementsByTagName('c')).forEach(cell => {
              const tAttr = cell.getAttribute('t');
              const vEl = cell.getElementsByTagName('v')[0];
              const isEl = cell.getElementsByTagName('is')[0];
              let val = '';
              if (tAttr === 's' && vEl) {
                val = sharedStrings[parseInt(vEl.textContent || '0', 10)] || '';
              } else if (tAttr === 'inlineStr' && isEl) {
                val = isEl.textContent || '';
              } else if (vEl) {
                val = vEl.textContent || '';
              }
              rowVals.push(val);
            });
            if (rowVals.some(v => v.trim() !== '')) rows.push(rowVals);
          });
          setSpecTables(prev => ({ ...prev, [targetIdx]: rows }));
        }
      }
    } catch (e) {}
  };

  const buildFreshForm = (poObj?: PurchaseOrder, reportIdx?: number): QAInspection => {
    const bObj = buyers.find(b => b.id === poObj?.b) || buyers[0];
    const fObj = factories.find(f => f.id === poObj?.f) || factories[0];
    const orderQty = poObj ? qty(poObj) : 0;
    const defaultEmp = employees.find(e => /qa|qc|quality/i.test(e.d));
    return {
      no: `INS-${String(reportIdx ?? inspections.length + 1).padStart(4, '0')}`,
      t: 'Final',
      po: poObj?.no || '',
      d: new Date().toISOString().slice(0, 10),
      by: defaultEmp?.n || 'Omar Farooq',
      dg: defaultEmp?.g || 'QA Manager',
      se: poObj?.season || 'SS27',
      fa: fObj ? `${fObj.name}${fObj.city ? `, ${fObj.city}` : ''}` : '',
      st: poObj?.style || '',
      bu: bObj?.name || '',
      oq: orderQty,
      lot: orderQty,
      lv: 'II',
      am: 2.5,
      an: 4.0,
      pc: 80,
      cof: 60,
      ccx: 8,
      mj: 0,
      mn: 0,
      res: 'Accepted',
      cols: Object.keys(poObj?.cells || {}),
      cg: JSON.parse(JSON.stringify(DEFAULT_GROUPS)),
      def: DEFAULT_DEFECTS.map(n => ({ n, mj: 0, mn: 0, d: '' })),
      ph: [],
      ms: [],
      rem: 'Garments inspected under AQL Level II. Workmanship and packing are satisfactory.'
    };
  };

  const [form, setForm] = useState<QAInspection>(() => buildFreshForm(activePO, inspections.length + 1));

  const aqlResult = aqlp(form.lot || 1, form.lv || 'II', form.am || 2.5);
  const minorAqlResult = aqlp(form.lot || 1, form.lv || 'II', form.an || 4.0);

  const totalMajor = (form.def || []).reduce((s, d) => s + (Number(d.mj) || 0), 0);
  const totalMinor = (form.def || []).reduce((s, d) => s + (Number(d.mn) || 0), 0);
  const isAqlPassed = totalMajor <= aqlResult.ac && totalMinor <= minorAqlResult.ac;

  const handleInspectorChange = (name: string) => {
    const emp = employees.find(e => e.n === name);
    setForm(prev => ({
      ...prev,
      by: name,
      dg: emp?.g || 'QA Inspector'
    }));
  };

  // Checklist add/remove
  const handleAddChecklistItem = (gIdx: number) => {
    const text = (newChecklistInputs[gIdx] || '').trim();
    if (!text) return;
    setForm(prev => {
      const updatedCg = JSON.parse(JSON.stringify(prev.cg || []));
      updatedCg[gIdx].it.push({ n: text, v: 'Good' });
      return { ...prev, cg: updatedCg };
    });
    setNewChecklistInputs(prev => ({ ...prev, [gIdx]: '' }));
  };

  const handleRemoveChecklistItem = (gIdx: number, iIdx: number) => {
    setForm(prev => {
      const updatedCg = JSON.parse(JSON.stringify(prev.cg || []));
      updatedCg[gIdx].it.splice(iIdx, 1);
      return { ...prev, cg: updatedCg };
    });
  };

  // Defect add/remove/update
  const handleDefectChange = (idx: number, field: 'mj' | 'mn' | 'd', value: any) => {
    const updated = [...(form.def || [])];
    updated[idx] = { ...updated[idx], [field]: value };
    setForm(prev => ({ ...prev, def: updated }));
  };

  const handleAddDefect = () => {
    const name = newDefectName.trim();
    if (!name) return;
    setForm(prev => ({
      ...prev,
      def: [...(prev.def || []), { n: name, mj: 0, mn: 0, d: '' }]
    }));
    setNewDefectName('');
  };

  const handleRemoveDefect = (idx: number) => {
    setForm(prev => ({
      ...prev,
      def: (prev.def || []).filter((_, i) => i !== idx)
    }));
  };

  // Defect Pictures upload/remove
  const handleDefectPhotosUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    Array.from(files).forEach(file => {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          setForm(prev => ({
            ...prev,
            ph: [...(prev.ph || []), { src: reader.result as string, cap: file.name.replace(/\.[^.]+$/, '') }]
          }));
        }
      };
      reader.readAsDataURL(file);
    });
    e.target.value = '';
  };

  const handleRemoveDefectPhoto = (idx: number) => {
    setForm(prev => ({
      ...prev,
      ph: (prev.ph || []).filter((_, i) => i !== idx)
    }));
  };

  // Spec Sheets upload/remove (printed on separate sheet)
  const handleSpecUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    const baseIdx = (form.ms || []).length;
    Array.from(files).forEach((file, offsetIdx) => {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          const dataUrl = reader.result as string;
          const targetIdx = baseIdx + offsetIdx;
          setForm(prev => ({
            ...prev,
            ms: [...(prev.ms || []), { src: dataUrl, cap: file.name }]
          }));
          parseSpreadsheetForPreview(dataUrl, file.name, targetIdx);
        }
      };
      reader.readAsDataURL(file);
    });
    e.target.value = '';
  };

  const handleRemoveSpec = (idx: number) => {
    setForm(prev => ({
      ...prev,
      ms: (prev.ms || []).filter((_, i) => i !== idx)
    }));
  };

  const handleSave = () => {
    onSaveInspection({
      ...form,
      po: activePO?.no || form.po,
      bu: form.bu || activeBuyer?.name || '',
      fa: form.fa || `${activeFactory?.name || ''}${activeFactory?.city ? `, ${activeFactory.city}` : ''}`,
      oq: form.oq || (activePO ? qty(activePO) : 0),
      mj: totalMajor,
      mn: totalMinor,
      res: form.res || (isAqlPassed ? 'Accepted' : 'Rejected')
    });
    alert('Inspection report saved successfully!');
    setActiveTab('list');
  };

  const handlePrintAndDownloadSpecs = () => {
    const specs = form.ms || [];
    const safePO = (activePO?.no || form.po || 'PO').replace(/[^a-zA-Z0-9_-]/g, '_');
    if (activeTab === 'form' && specs.length > 0) {
      specs.forEach((sp, idx) => {
        if (!sp.src) return;
        const origName = (sp.cap || `spec-${idx + 1}`).replace(/[^a-zA-Z0-9._-]/g, '_');
        let ext = '';
        if (!/\.[a-zA-Z0-9]{2,5}$/.test(origName)) {
          if (sp.src.startsWith('data:application/pdf')) ext = '.pdf';
          else if (sp.src.startsWith('data:image/png')) ext = '.png';
          else if (sp.src.startsWith('data:image/')) ext = '.jpg';
          else if (sp.src.includes('spreadsheetml')) ext = '.xlsx';
          else if (sp.src.includes('csv')) ext = '.csv';
        }
        const a = document.createElement('a');
        a.href = sp.src;
        a.download = `${safePO}_${origName}${ext}`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
      });
      setTimeout(() => window.print(), 250);
    } else {
      window.print();
    }
  };

  return (
    <div>
      <style>{`
        .qa-spec-print-note, .qa-defect-print-page { display: none; }
        @media print {
          .qa-spec-print-note, .qa-defect-print-page { display: block !important; }
          .qa-spec-page {
            break-before: page !important;
            page-break-before: always !important;
            margin-top: 0 !important;
            padding: 10mm 8mm !important;
            box-shadow: none !important;
            border: none !important;
          }
          .qa-spec-table-wrap { overflow: visible !important; width: 100% !important; }
          .qa-spec-table {
            width: 100% !important;
            table-layout: auto !important;
            font-size: 8.5px !important;
            border-collapse: collapse !important;
          }
          .qa-spec-table th, .qa-spec-table td {
            padding: 3px 4px !important;
            border: 1px solid #cbd5e1 !important;
            white-space: normal !important;
            word-break: break-word !important;
          }
          .qa-spec-img {
            max-width: 100% !important;
            max-height: 225mm !important;
            width: auto !important;
            height: auto !important;
            object-fit: contain !important;
            page-break-inside: avoid !important;
          }
        }
      `}</style>
      <div className="np" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px', flexWrap: 'wrap', gap: '8px' }}>
        <h2>QA Inspection &amp; AQL Audit</h2>
        <div style={{ display: 'flex', gap: '8px' }}>
          <button className="l" onClick={() => setActiveTab(activeTab === 'form' ? 'list' : 'form')}>
            {activeTab === 'form' ? `📋 Saved Reports (${inspections.length})` : '📝 Inspection Form'}
          </button>
          {activeTab === 'form' && (
            <button className="s" onClick={handleSave}>
              💾 Save Inspection Report
            </button>
          )}
          <button onClick={handlePrintAndDownloadSpecs}>
            🖨️ Print / Save Document
          </button>
        </div>
      </div>

      {activeTab === 'form' ? (
        <div>
          <div className="np" style={{ marginBottom: '14px' }}>
            <label style={{ maxWidth: '340px' }}>
              Select Purchase Order to Inspect:
              <select
                value={selectedPO}
                onChange={e => {
                  const poNo = e.target.value;
                  onSelectPO(poNo);
                  const p = pos.find(x => x.no === poNo);
                  // Reset previous data completely when selecting a new PO
                  setForm(buildFreshForm(p, inspections.length + 1));
                  setNewChecklistInputs({});
                  setNewDefectName('');
                  setSpecTables({});
                }}
              >
                {pos.map(p => (
                  <option key={p.no} value={p.no}>
                    {p.no} - {p.style}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="doc pdoc">
            <div className="lh">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/logo.png" alt="Sourix Logo" />
              <b>Sourix Sourcing Private Limited</b>
            </div>

            <div className="cqa">
              <div className="qt" style={{ justifyContent: 'space-between' }}>
                <div>
                  <div className="qt1">{form.t.toUpperCase()} QUALITY INSPECTION REPORT</div>
                  <div className="qt2">Report No. {form.no} · PO: {activePO?.no || form.po}</div>
                </div>
                <div
                  className="qres"
                  style={{
                    background: form.res === 'Accepted' ? '#1f7a4d' : form.res === 'Rejected' ? '#c0392b' : '#b7791f'
                  }}
                >
                  {form.res.toUpperCase()}
                </div>
              </div>

              {/* KPI Summary */}
              <div className="qsum">
                <div>
                  <span>Inspection Date</span>
                  <b>{fmtDate(form.d)}</b>
                </div>
                <div>
                  <span>Inspector</span>
                  <b>{form.by}</b>
                  <span>{form.dg}</span>
                </div>
                <div>
                  <span>Inspected Quantity</span>
                  <b>{fmt(form.lot)} pcs</b>
                </div>
                <div>
                  <span>Defects (Maj / Min)</span>
                  <b>{totalMajor} / {totalMinor}</b>
                </div>
              </div>

              {/* Auto-Populated PO / Buyer / Factory Details */}
              <table className="qk" style={{ marginBottom: '12px' }}>
                <tbody>
                  <tr>
                    <th>Customer (Buyer)</th>
                    <td><b>{form.bu || activeBuyer?.name || '-'}</b></td>
                    <th>Factory (Supplier)</th>
                    <td><b>{form.fa || activeFactory?.name || '-'}</b></td>
                  </tr>
                  <tr>
                    <th>PO Number</th>
                    <td><b>{activePO?.no || form.po}</b></td>
                    <th>Order Quantity</th>
                    <td><b>{fmt(form.oq || (activePO ? qty(activePO) : 0))} pcs</b></td>
                  </tr>
                  <tr>
                    <th>Style No.</th>
                    <td>{form.st || activePO?.style || '-'}</td>
                    <th>Season</th>
                    <td>{form.se || activePO?.season || '-'}</td>
                  </tr>
                </tbody>
              </table>

              {/* General Details */}
              <h4 className="np">Inspection General Information</h4>
              <div className="g np">
                <label>
                  Inspection Type
                  <select value={form.t} onChange={e => setForm({ ...form, t: e.target.value as any })}>
                    <option value="Final">Final Inspection (FRI)</option>
                    <option value="Inline">Inline Inspection</option>
                    <option value="Finishing Inline">Finishing Inline Inspection</option>
                  </select>
                </label>
                <label>
                  Inspection Report No.
                  <input
                    value={form.no}
                    onChange={e => setForm({ ...form, no: e.target.value })}
                  />
                </label>
                <label>
                  Inspected By (Quality Officer)
                  <select value={form.by} onChange={e => handleInspectorChange(e.target.value)}>
                    {employees.map(emp => (
                      <option key={emp.id || emp.n} value={emp.n}>
                        {emp.n} ({emp.d})
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  Date of Inspection
                  <input
                    type="date"
                    value={form.d}
                    onChange={e => setForm({ ...form, d: e.target.value })}
                  />
                </label>
                <label>
                  Inspection Lot Quantity (pcs)
                  <input
                    type="number"
                    value={form.lot}
                    onChange={e => setForm({ ...form, lot: parseInt(e.target.value, 10) || 0 })}
                  />
                </label>
                <label>
                  AQL Sampling Level
                  <select value={form.lv} onChange={e => setForm({ ...form, lv: e.target.value })}>
                    <option value="I">Level I (Reduced)</option>
                    <option value="II">Level II (Normal - Standard)</option>
                    <option value="III">Level III (Tightened)</option>
                  </select>
                </label>
                <label>
                  Major AQL
                  <select value={form.am} onChange={e => setForm({ ...form, am: parseFloat(e.target.value) })}>
                    <option value="1.0">1.0</option>
                    <option value="1.5">1.5</option>
                    <option value="2.5">2.5 (Standard)</option>
                    <option value="4.0">4.0</option>
                  </select>
                </label>
                <label>
                  Minor AQL
                  <select value={form.an} onChange={e => setForm({ ...form, an: parseFloat(e.target.value) })}>
                    <option value="2.5">2.5</option>
                    <option value="4.0">4.0 (Standard)</option>
                    <option value="6.5">6.5</option>
                  </select>
                </label>
              </div>

              {/* AQL Results Card */}
              <div style={{ background: '#f4f6fb', border: '1px solid var(--bd)', borderLeft: '4px solid var(--hi)', padding: '10px 14px', margin: '10px 0', borderRadius: '4px' }}>
                <strong style={{ color: 'var(--ac)' }}>ISO 2859-1 Sampling Plan: </strong>
                Sample Size: <b>{aqlResult.n} pcs</b> · Major Accept ≤ <b>{aqlResult.ac}</b> (Found: {totalMajor}) · Minor Accept ≤ <b>{minorAqlResult.ac}</b> (Found: {totalMinor})
                {' — '}
                <span className={`p ${isAqlPassed ? 'ok' : 'er'}`} style={{ marginLeft: '6px' }}>
                  {isAqlPassed ? 'Within AQL Limits (PASS)' : 'Exceeds Allowed AQL (FAIL)'}
                </span>
              </div>

              {/* Workmanship Checklist (Add & Remove Enabled) */}
              <h4 style={{ marginTop: '14px' }}>Workmanship &amp; Packing Evaluation Checklist</h4>
              <div className="qcl" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '8px' }}>
                {(form.cg || []).map((grp, gIdx) => (
                  <div key={gIdx} style={{ border: '1px solid var(--bd)', borderRadius: '4px', display: 'flex', flexDirection: 'column' }}>
                    <b style={{ display: 'block', background: '#f4f6fb', padding: '4px 8px', fontSize: '11px', color: 'var(--ac)' }}>
                      {grp.n}
                    </b>
                    <div style={{ flex: 1 }}>
                      {grp.it.map((item, iIdx) => (
                        <p key={iIdx} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '4px', padding: '3px 8px', margin: 0, borderBottom: '1px dotted var(--bd)', fontSize: '11px' }}>
                          <span style={{ flex: 1 }}>{item.n}</span>
                          <span style={{ fontSize: '10px', fontWeight: 600 }} className="pv">{item.v}</span>
                          <select
                            className="np"
                            style={{ width: '82px', padding: '1px', fontSize: '10px' }}
                            value={item.v}
                            onChange={e => {
                              const updatedCg = JSON.parse(JSON.stringify(form.cg || []));
                              updatedCg[gIdx].it[iIdx].v = e.target.value as any;
                              setForm({ ...form, cg: updatedCg });
                            }}
                          >
                            <option value="Good">Good</option>
                            <option value="Need Impr.">Need Impr.</option>
                            <option value="Bad">Bad</option>
                            <option value="N/A">N/A</option>
                          </select>
                          <button
                            type="button"
                            className="l np"
                            title="Remove checklist item"
                            style={{ padding: '1px 5px', fontSize: '10px', color: 'var(--er)' }}
                            onClick={() => handleRemoveChecklistItem(gIdx, iIdx)}
                          >
                            ✕
                          </button>
                        </p>
                      ))}
                    </div>
                    <div className="np" style={{ display: 'flex', gap: '4px', padding: '5px 6px', background: '#f8fafc', borderTop: '1px solid var(--bd)' }}>
                      <input
                        placeholder="Add item..."
                        value={newChecklistInputs[gIdx] || ''}
                        onChange={e => setNewChecklistInputs(prev => ({ ...prev, [gIdx]: e.target.value }))}
                        style={{ flex: 1, fontSize: '11px', padding: '2px 6px', height: '26px' }}
                      />
                      <button
                        type="button"
                        className="l"
                        style={{ padding: '2px 8px', fontSize: '11px', height: '26px' }}
                        onClick={() => handleAddChecklistItem(gIdx)}
                      >
                        + Add
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              {/* Defects Log Table (Add & Remove Enabled) */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '16px', flexWrap: 'wrap', gap: '8px' }}>
                <h4 style={{ margin: 0 }}>Defects Observed &amp; Classification</h4>
                <div className="np" style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
                  <input
                    placeholder="Add defect (e.g. QC230 - Broken Stitch)"
                    value={newDefectName}
                    onChange={e => setNewDefectName(e.target.value)}
                    style={{ width: '250px', height: '30px', padding: '2px 8px', fontSize: '12px' }}
                  />
                  <button
                    type="button"
                    className="l"
                    style={{ height: '30px', padding: '0 12px', fontSize: '12px' }}
                    onClick={handleAddDefect}
                  >
                    + Add Defect
                  </button>
                </div>
              </div>
              <table className="qdt" style={{ marginTop: '6px' }}>
                <thead>
                  <tr>
                    <th>Defect Description</th>
                    <th style={{ width: '80px', textAlign: 'center' }}>Major</th>
                    <th style={{ width: '80px', textAlign: 'center' }}>Minor</th>
                    <th>Defect Details &amp; Location</th>
                    <th className="np actions-col" style={{ width: '48px', textAlign: 'center' }}>Remove</th>
                  </tr>
                </thead>
                <tbody>
                  {(form.def || []).map((d, dIdx) => (
                    <tr key={dIdx}>
                      <td><b>{d.n}</b></td>
                      <td style={{ textAlign: 'center' }}>
                        <input
                          type="number"
                          min="0"
                          placeholder="0"
                          style={{ width: '60px', textAlign: 'center', padding: '2px', display: 'inline-block', margin: '0 auto' }}
                          value={d.mj ? d.mj : ''}
                          onChange={e => handleDefectChange(dIdx, 'mj', e.target.value === '' ? 0 : parseInt(e.target.value, 10) || 0)}
                        />
                      </td>
                      <td style={{ textAlign: 'center' }}>
                        <input
                          type="number"
                          min="0"
                          placeholder="0"
                          style={{ width: '60px', textAlign: 'center', padding: '2px', display: 'inline-block', margin: '0 auto' }}
                          value={d.mn ? d.mn : ''}
                          onChange={e => handleDefectChange(dIdx, 'mn', e.target.value === '' ? 0 : parseInt(e.target.value, 10) || 0)}
                        />
                      </td>
                      <td>
                        <input
                          style={{ padding: '2px 4px' }}
                          value={d.d}
                          placeholder="e.g. at left sleeve seam"
                          onChange={e => handleDefectChange(dIdx, 'd', e.target.value)}
                        />
                      </td>
                      <td className="np actions-col" style={{ textAlign: 'center' }}>
                        <button
                          type="button"
                          className="l"
                          title="Remove defect row"
                          style={{ padding: '2px 6px', fontSize: '11px', color: 'var(--er)' }}
                          onClick={() => handleRemoveDefect(dIdx)}
                        >
                          ✕
                        </button>
                      </td>
                    </tr>
                  ))}
                  <tr className="t">
                    <td style={{ verticalAlign: 'middle' }}><b>Total Defects Count</b></td>
                    <td style={{ textAlign: 'center', verticalAlign: 'middle' }}><b>{totalMajor}</b></td>
                    <td style={{ textAlign: 'center', verticalAlign: 'middle' }}><b>{totalMinor}</b></td>
                    <td style={{ verticalAlign: 'middle' }}><b>Combined: {totalMajor + totalMinor}</b></td>
                    <td className="np actions-col"></td>
                  </tr>
                </tbody>
              </table>

              {/* Defect Pictures Section (Add & Remove) */}
              {( (form.ph && form.ph.length > 0) || true ) && (
                <div className="np" style={{ marginTop: '14px' }}>
                  <datalist id="defect-faults-list">
                    {(form.def || []).map((d, i) => (
                      <option key={i} value={d.n} />
                    ))}
                  </datalist>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
                    <h4 style={{ margin: 0 }}>Defect Pictures</h4>
                    <label className="np" style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', margin: 0, fontSize: '12px' }}>
                      <span>Upload Defect Photos:</span>
                      <input type="file" accept="image/*" multiple onChange={handleDefectPhotosUpload} style={{ width: 'auto' }} />
                    </label>
                  </div>
                  {(form.ph || []).length > 0 && (
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(170px, 1fr))', gap: '10px', marginTop: '8px' }}>
                      {(form.ph || []).map((img, idx) => (
                        <div key={idx} style={{ border: '1px solid var(--bd)', borderRadius: '6px', padding: '6px', background: '#fff', textAlign: 'center' }}>
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={img.src}
                            alt={img.cap || `Defect ${idx + 1}`}
                            style={{ width: '100%', height: '120px', objectFit: 'contain', borderRadius: '4px' }}
                          />
                          <div className="np" style={{ textAlign: 'left', marginTop: '6px' }}>
                            <span style={{ fontSize: '10px', fontWeight: 700, color: 'var(--ac)', display: 'block', marginBottom: '2px' }}>
                              Fault Name / Issue:
                            </span>
                            <input
                              list="defect-faults-list"
                              value={img.cap || ''}
                              placeholder="Select or type fault name..."
                              onChange={e => {
                                const nextPh = [...(form.ph || [])];
                                nextPh[idx] = { ...nextPh[idx], cap: e.target.value };
                                setForm({ ...form, ph: nextPh });
                              }}
                              style={{ fontSize: '11px', padding: '3px 6px', width: '100%' }}
                            />
                          </div>
                          <div className="pv" style={{ fontSize: '10px', marginTop: '4px', fontWeight: 700, color: '#c0392b' }}>
                            Fault: {img.cap || 'Unspecified'}
                          </div>
                          <button
                            type="button"
                            className="l np"
                            style={{ marginTop: '4px', padding: '2px 8px', fontSize: '11px', color: 'var(--er)' }}
                            onClick={() => handleRemoveDefectPhoto(idx)}
                          >
                            ✕ Remove
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Spec Sheet Upload Controls (prints on separate sheet below) */}
              <div className="np" style={{ marginTop: '14px', padding: '10px 12px', background: '#f8fafc', border: '1px solid var(--bd)', borderRadius: '6px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
                  <div>
                    <strong style={{ color: 'var(--ac)' }}>Specification Sheet (Auto-Downloads with PO Name on Print)</strong>
                    <div style={{ fontSize: '11px', color: 'var(--mu)' }}>Upload specification sheet (Image, PDF, or Excel .xlsx/.csv). Clicking Print auto-downloads these files separately with the PO name.</div>
                  </div>
                  <input type="file" accept="image/*,.pdf,.xlsx,.xls,.csv" multiple onChange={handleSpecUpload} style={{ width: 'auto' }} />
                </div>
                {(form.ms || []).length > 0 && (
                  <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginTop: '8px' }}>
                    {(form.ms || []).map((sp, idx) => (
                      <div key={idx} style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', background: '#fff', border: '1px solid var(--bd)', padding: '4px 8px', borderRadius: '6px', fontSize: '11px' }}>
                        <span>📄 {sp.cap || `Spec Sheet ${idx + 1}`}</span>
                        <button
                          type="button"
                          className="l"
                          style={{ padding: '1px 6px', fontSize: '10px', color: 'var(--er)' }}
                          onClick={() => handleRemoveSpec(idx)}
                        >
                          ✕ Remove
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Remarks & Final Decision */}
              <h4 style={{ marginTop: '14px' }}>Inspector Overall Remarks</h4>
              <textarea
                rows={3}
                value={form.rem || ''}
                onChange={e => setForm({ ...form, rem: e.target.value })}
              />

              <div style={{ marginTop: '10px', display: 'flex', gap: '12px', alignItems: 'center' }}>
                <strong>Final Inspection Verdict:</strong>
                <select
                  value={form.res}
                  onChange={e => setForm({ ...form, res: e.target.value as any })}
                  style={{ width: '160px', fontWeight: 700 }}
                >
                  <option value="Accepted">Accepted (Pass)</option>
                  <option value="Rejected">Rejected (Fail)</option>
                  <option value="Recheck">Recheck Required</option>
                </select>
              </div>

              {form.res === 'Accepted' && (
                <div
                  className="np"
                  style={{
                    marginTop: '10px',
                    padding: '8px 12px',
                    borderRadius: '6px',
                    border: '1.5px solid #1f7a4d',
                    background: '#ecf8f1',
                    color: '#145334',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    flexWrap: 'wrap',
                    gap: '8px',
                    fontSize: '12px'
                  }}
                >
                  <span>
                    <b>✅ Order Closure Confirmed:</b> PO <b>{activePO?.no || form.po}</b> will be marked as <b>Closed</b> when this Accepted report is saved.
                  </span>
                  <span
                    style={{
                      background: '#1f7a4d',
                      color: '#fff',
                      padding: '2px 10px',
                      borderRadius: '12px',
                      fontWeight: 700,
                      fontSize: '11px'
                    }}
                  >
                    PO STATUS: CLOSED
                  </span>
                </div>
              )}

              {/* Signatures */}
              <div className="qsig" style={{ marginTop: '36px' }}>
                <div>
                  ___________________________________________<br />
                  <strong>QA Inspector: {form.by}</strong><br />
                  <span style={{ fontSize: '10px', color: '#666' }}>{form.dg} · Date: {fmtDate(form.d)}</span>
                </div>
                <div>
                  ___________________________________________<br />
                  <strong>Factory Quality Representative</strong><br />
                  <span style={{ fontSize: '10px', color: '#666' }}>Name, Stamp &amp; Acknowledgement</span>
                </div>
              </div>
            </div>
          </div>

          {/* Page 2: Dedicated Printable Sheet for Defect Pictures (after signatures) */}
          {(form.ph || []).length > 0 && (
            <div className="doc pdoc qa-spec-page qa-defect-print-page">
              <div className="lh">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/logo.png" alt="Sourix Logo" loading="eager" />
                <b>Sourix Sourcing Private Limited</b>
              </div>
              <div className="cqa">
                <div className="qt" style={{ flexDirection: 'column', alignItems: 'center' }}>
                  <div className="qt1">DEFECT PICTURES</div>
                  <div className="qt2">
                    Report No. {form.no} · PO: {activePO?.no || form.po} · Style: {form.st || activePO?.style} · Buyer: {form.bu || activeBuyer?.name}
                  </div>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '12px', marginTop: '14px' }}>
                  {(form.ph || []).map((img, idx) => (
                    <div
                      key={idx}
                      style={{
                        border: '1px solid #cbd5e1',
                        borderRadius: '6px',
                        padding: '8px',
                        background: '#fff',
                        textAlign: 'center',
                        breakInside: 'avoid',
                        pageBreakInside: 'avoid'
                      }}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={img.src}
                        alt={img.cap || `Defect ${idx + 1}`}
                        style={{ width: '100%', height: '210px', objectFit: 'contain', borderRadius: '4px' }}
                      />
                      <div style={{ fontSize: '11px', marginTop: '6px', fontWeight: 700, color: '#c0392b' }}>
                        Fault {idx + 1}: {img.cap || 'Unspecified'}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* On-Screen Preview Only for Uploaded Spec Sheets (auto-downloaded with PO name on Print) */}
          {(form.ms || []).map((sp, idx) => (
            <div key={idx} className="doc pdoc np" style={{ marginTop: '20px' }}>
              <div className="lh">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/logo.png" alt="Sourix Logo" loading="eager" />
                <b>Sourix Sourcing Private Limited</b>
              </div>
              <div className="cqa">
                <div className="qt" style={{ flexDirection: 'column', alignItems: 'center' }}>
                  <div className="qt1">SPECIFICATION SHEET ({sp.cap || `Page ${idx + 1}`})</div>
                  <div className="qt2">
                    Report No. {form.no} · PO: {activePO?.no || form.po} · Style: {form.st || activePO?.style} · Buyer: {form.bu || activeBuyer?.name}
                  </div>
                </div>
                <div style={{ marginTop: '10px' }}>
                  {sp.src.startsWith('data:image/') ? (
                    <div style={{ textAlign: 'center' }}>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={sp.src}
                        alt={sp.cap || `Spec Sheet ${idx + 1}`}
                        className="qa-spec-img"
                        style={{ maxWidth: '100%', maxHeight: '225mm', objectFit: 'contain', border: '1px solid #cbd5e1', borderRadius: '4px' }}
                      />
                    </div>
                  ) : sp.src.startsWith('data:application/pdf') || /\.pdf$/i.test(sp.cap || '') ? (
                    <div>
                      <iframe
                        className="np"
                        src={sp.src}
                        title={sp.cap || `Spec Sheet PDF ${idx + 1}`}
                        style={{ width: '100%', height: '720px', border: '1px solid #cbd5e1', borderRadius: '6px', background: '#fff' }}
                      />
                      <div
                        className="qa-spec-print-note"
                        style={{ padding: '24px', border: '1px solid #cbd5e1', borderRadius: '6px', textAlign: 'center', fontSize: '12px' }}
                      >
                        <b>PDF Specification Sheet Attached:</b> {sp.cap || `Spec Sheet ${idx + 1}`}
                        <div style={{ marginTop: '6px', fontSize: '11px', color: '#475569' }}>
                          Open or print the attached PDF directly using the Download button on screen (browsers cannot embed PDF iframes in Print Preview).
                        </div>
                      </div>
                      <div className="np" style={{ textAlign: 'right', marginTop: '6px' }}>
                        <a href={sp.src} download={sp.cap || `spec-sheet-${idx + 1}.pdf`} className="lk">
                          ⬇ Download PDF ({sp.cap})
                        </a>
                      </div>
                    </div>
                  ) : specTables[idx] && specTables[idx].length > 0 ? (
                    <div className="tw qa-spec-table-wrap">
                      <table className="qdt qa-spec-table">
                        <thead>
                          <tr>
                            {specTables[idx][0].map((cell, cIdx) => (
                              <th key={cIdx}>{cell || `Col ${cIdx + 1}`}</th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {specTables[idx].slice(1).map((row, rIdx) => (
                            <tr key={rIdx}>
                              {specTables[idx][0].map((_, cIdx) => (
                                <td key={cIdx}>{row[cIdx] ?? ''}</td>
                              ))}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  ) : (
                    <div style={{ padding: '18px', border: '1px solid #cbd5e1', borderRadius: '6px', background: '#f8fafc', textAlign: 'center' }}>
                      <div style={{ fontSize: '14px', fontWeight: 700, color: 'var(--ac)', marginBottom: '6px' }}>
                        📊 {sp.cap || `Specification Sheet ${idx + 1}`}
                      </div>
                      <a href={sp.src} download={sp.cap || `spec-sheet-${idx + 1}`} className="lk">
                        ⬇ Download / Open Specification File
                      </a>
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        /* Saved Inspection Reports Directory */
        <div>
          <PrintLetterhead title="Quality Audit & Inspection Reports" />
          <div className="tw">
          <table>
            <thead>
              <tr>
                <th>Report #</th>
                <th>Type</th>
                <th>PO #</th>
                <th>Date</th>
                <th>Inspector</th>
                <th>Major Defects</th>
                <th>Minor Defects</th>
                <th>Verdict</th>
                <th className="np actions-col">Actions</th>
              </tr>
            </thead>
            <tbody>
              {inspections.map((ins, idx) => (
                <tr key={ins.no}>
                  <td><b>{ins.no}</b></td>
                  <td>{ins.t}</td>
                  <td>{ins.po}</td>
                  <td>{fmtDate(ins.d)}</td>
                  <td>{ins.by}</td>
                  <td>{ins.mj}</td>
                  <td>{ins.mn}</td>
                  <td>
                    <span className={`p ${ins.res === 'Accepted' ? 'ok' : 'er'}`}>
                      {ins.res}
                    </span>
                  </td>
                  <td className="np actions-col">
                    <a
                      className="lk"
                      onClick={() => {
                        setForm(ins);
                        setActiveTab('form');
                      }}
                    >
                      View / Edit
                    </a>
                    {' · '}
                    <a
                      className="lk"
                      style={{ color: 'var(--er)' }}
                      onClick={() => {
                        if (confirm(`Remove report ${ins.no}?`)) {
                          onDeleteInspection(idx);
                        }
                      }}
                    >
                      Delete
                    </a>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          </div>
        </div>
      )}
    </div>
  );
}