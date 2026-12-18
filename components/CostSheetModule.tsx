'use client';

import React, { useState } from 'react';
import { Buyer, Factory, PurchaseOrder, CostSheet, CostSection, CostItem } from '@/lib/types';
import { fmt } from '@/lib/utils';
import PrintLetterhead from './PrintLetterhead';

interface CostSheetModuleProps {
  pos: PurchaseOrder[];
  buyers: Buyer[];
  factories: Factory[];
  costSheets: CostSheet[];
  onSaveCostSheet: (cs: CostSheet) => void;
  onDeleteCostSheet: (id: string) => void;
}

const DEFAULT_SECTIONS: CostSection[] = [
  {
    n: 'Fabric',
    it: [
      { n: 'Main Fabric (100% Cotton)', u: 'mtr', q: 1.2, w: 5, r: 3.2 }
    ]
  },
  {
    n: 'Trims & Accessories',
    it: [
      { n: 'Main Zipper (YKK)', u: 'pc', q: 1, w: 0, r: 0.35 },
      { n: 'Sewing Thread', u: 'cone', q: 0.05, w: 0, r: 2.0 },
      { n: 'Main Label & Care Label', u: 'set', q: 1, w: 0, r: 0.15 }
    ]
  },
  {
    n: 'CMT (Cut, Make, Trim)',
    it: [
      { n: 'Stitching / Making Charge', u: 'pc', q: 1, w: 0, r: 1.25 }
    ]
  },
  {
    n: 'Washing, Print & Embroidery',
    it: [
      { n: 'Garment Enzyme Wash', u: 'pc', q: 1, w: 0, r: 0.30 }
    ]
  },
  {
    n: 'Packing & Carton Share',
    it: [
      { n: 'Individual Polybag & Carton', u: 'pc', q: 1, w: 0, r: 0.25 }
    ]
  },
  {
    n: 'Testing, Quality & Inland Freight',
    it: [
      { n: 'Lab Testing & Inspection Fee', u: 'pc', q: 1, w: 0, r: 0.10 },
      { n: 'Inland Transport to Port', u: 'pc', q: 1, w: 0, r: 0.15 }
    ]
  }
];

export default function CostSheetModule({
  pos,
  buyers,
  factories,
  costSheets,
  onSaveCostSheet,
  onDeleteCostSheet
}: CostSheetModuleProps) {
  const [activeTab, setActiveTab] = useState<'editor' | 'list'>('editor');
  const [isImgOpen, setIsImgOpen] = useState(false);

  const [currentCS, setCurrentCS] = useState<CostSheet>({
    id: `cs-${Date.now()}`,
    ref: `CS-${String(costSheets.length + 1).padStart(3, '0')}`,
    dt: new Date().toISOString().slice(0, 10),
    buyer: buyers[0]?.name || 'Chubbies, Inc.',
    style: 'CH-1021',
    desc: 'Ladies Bottoms - Short',
    season: 'SS27',
    po: 'PO-2026-001',
    qty: 1000,
    oh: 8,
    pf: 10,
    mg: 10,
    cm: 5,
    tp: 8.50,
    qc: 'USD',
    mdl: 'Trading',
    cb: 'Buyer',
    fac: factories[0]?.name || 'Noor Leather Garments (PVT) Ltd.',
    sec: JSON.parse(JSON.stringify(DEFAULT_SECTIONS))
  });

  // Calculate line amount: q * (1 + w/100) * r
  const lineAmount = (item: CostItem) => {
    const q = Number(item.q) || 0;
    const w = Number(item.w) || 0;
    const r = Number(item.r) || 0;
    return q * (1 + w / 100) * r;
  };

  const sectionSubtotal = (section: CostSection) => {
    return (section.it || []).reduce((sum, item) => sum + lineAmount(item), 0);
  };

  const baseCost = (currentCS.sec || []).reduce((sum, sec) => sum + sectionSubtotal(sec), 0);
  const overheadAmount = (baseCost * (Number(currentCS.oh) || 0)) / 100;
  const isTrading = currentCS.mdl === 'Trading';
  const profitMarginPercent = isTrading ? (Number(currentCS.mg) || 10) : (Number(currentCS.cm) || 5);
  const profitAmount = ((baseCost + overheadAmount) * profitMarginPercent) / 100;
  const quotedPrice = baseCost + overheadAmount + (isTrading || currentCS.cb === 'Buyer' ? profitAmount : 0);

  const targetDiff = currentCS.tp ? quotedPrice - Number(currentCS.tp) : 0;

  const handleLinkPO = (poNo: string) => {
    const po = pos.find(p => p.no === poNo);
    if (!po) return;
    const bObj = buyers.find(b => b.id === po.b);
    const fObj = factories.find(f => f.id === po.f);
    setCurrentCS(prev => ({
      ...prev,
      po: po.no,
      buyer: bObj?.name || prev.buyer,
      style: po.style,
      desc: po.desc,
      season: po.season || prev.season,
      tp: po.fp || prev.tp,
      fac: fObj?.name || prev.fac,
      mdl: po.model
    }));
  };

  const handleAddItem = (secIdx: number) => {
    const updatedSec = [...currentCS.sec];
    updatedSec[secIdx].it.push({ n: 'New Item', u: 'pc', q: 1, w: 0, r: 0 });
    setCurrentCS({ ...currentCS, sec: updatedSec });
  };

  const handleRemoveItem = (secIdx: number, itemIdx: number) => {
    const updatedSec = [...currentCS.sec];
    updatedSec[secIdx].it.splice(itemIdx, 1);
    setCurrentCS({ ...currentCS, sec: updatedSec });
  };

  const handleItemChange = (secIdx: number, itemIdx: number, field: keyof CostItem, val: any) => {
    const updatedSec = [...currentCS.sec];
    updatedSec[secIdx].it[itemIdx] = {
      ...updatedSec[secIdx].it[itemIdx],
      [field]: val
    };
    setCurrentCS({ ...currentCS, sec: updatedSec });
  };

  const handleSave = () => {
    onSaveCostSheet(currentCS);
    alert(`Cost Sheet ${currentCS.ref} saved successfully!`);
    setActiveTab('list');
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setCurrentCS(prev => ({ ...prev, img: reader.result as string }));
      }
    };
    reader.readAsDataURL(file);
  };

  const handleNewCostSheet = () => {
    setCurrentCS({
      id: `cs-${Date.now()}`,
      ref: `CS-${String(costSheets.length + 1).padStart(3, '0')}`,
      dt: new Date().toISOString().slice(0, 10),
      buyer: buyers[0]?.name || '',
      style: '',
      desc: '',
      season: 'SS27',
      po: '',
      qty: 1000,
      oh: 8,
      pf: 10,
      mg: 10,
      cm: 5,
      qc: 'USD',
      mdl: 'Trading',
      cb: 'Buyer',
      fac: factories[0]?.name || '',
      img: '',
      sec: JSON.parse(JSON.stringify(DEFAULT_SECTIONS))
    });
    setActiveTab('editor');
  };

  return (
    <div>
      <div className="np" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px', flexWrap: 'wrap', gap: '8px' }}>
        <h2>Garment Costing Sheet</h2>
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          <button className="l" onClick={() => setActiveTab(activeTab === 'editor' ? 'list' : 'editor')}>
            {activeTab === 'editor' ? `📋 Saved Cost Sheets (${costSheets.length})` : '🧮 Costing Editor'}
          </button>
          <button className="l" onClick={handleNewCostSheet}>
            + New Cost Sheet
          </button>
          {activeTab === 'editor' && (
            <button className="s" onClick={handleSave}>
              💾 Save Cost Sheet
            </button>
          )}
          <button onClick={() => window.print()}>
            🖨️ Print / Save Document
          </button>
        </div>
      </div>

      {activeTab === 'editor' ? (
        <div className="doc pdoc cst">
          <div className="lh">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/logo.png" alt="Sourix Logo" />
            <b>Sourix Sourcing Private Limited</b>
          </div>

          <div className="cqa">
            <div className="qt" style={{ justifyContent: 'center' }}>
              <div className="qt1">GARMENT PRE-PRODUCTION COST SHEET ({currentCS.ref})</div>
            </div>

            {/* General Information */}
            <div className="g np">
              <label>
                Cost Sheet Ref #
                <input
                  value={currentCS.ref}
                  onChange={e => setCurrentCS({ ...currentCS, ref: e.target.value })}
                />
              </label>
              <label>
                Date
                <input
                  type="date"
                  value={currentCS.dt}
                  onChange={e => setCurrentCS({ ...currentCS, dt: e.target.value })}
                />
              </label>
              <label>
                Link with PO (Optional)
                <select value={currentCS.po || ''} onChange={e => handleLinkPO(e.target.value)}>
                  <option value="">- None -</option>
                  {pos.map(p => (
                    <option key={p.no} value={p.no}>
                      {p.no} - {p.style}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Buyer
                <input
                  value={currentCS.buyer || ''}
                  onChange={e => setCurrentCS({ ...currentCS, buyer: e.target.value })}
                />
              </label>
              <label>
                Style No.
                <input
                  value={currentCS.style || ''}
                  onChange={e => setCurrentCS({ ...currentCS, style: e.target.value })}
                />
              </label>
              <label>
                Description
                <input
                  value={currentCS.desc || ''}
                  onChange={e => setCurrentCS({ ...currentCS, desc: e.target.value })}
                />
              </label>
              <label>
                Season
                <input
                  value={currentCS.season || ''}
                  onChange={e => setCurrentCS({ ...currentCS, season: e.target.value })}
                />
              </label>
              <label>
                Target Factory
                <input
                  value={currentCS.fac || ''}
                  onChange={e => setCurrentCS({ ...currentCS, fac: e.target.value })}
                />
              </label>
              <label>
                Order Qty (pcs)
                <input
                  type="number"
                  value={currentCS.qty}
                  onChange={e => setCurrentCS({ ...currentCS, qty: parseInt(e.target.value, 10) || 1 })}
                />
              </label>
              <label>
                Quote Currency
                <select value={currentCS.qc} onChange={e => setCurrentCS({ ...currentCS, qc: e.target.value })}>
                  <option value="USD">USD ($)</option>
                  <option value="EUR">EUR (€)</option>
                  <option value="PKR">PKR (Rs)</option>
                  <option value="GBP">GBP (£)</option>
                </select>
              </label>
              <label>
                Business Model
                <select
                  value={currentCS.mdl}
                  onChange={e => setCurrentCS({ ...currentCS, mdl: e.target.value as any })}
                >
                  <option value="Trading">Trading</option>
                  <option value="Commission">Commission</option>
                </select>
              </label>
              <label>
                Garment Picture (Optional)
                <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleImageUpload}
                    style={{ padding: '4px' }}
                  />
                  {currentCS.img && (
                    <button
                      type="button"
                      className="l"
                      style={{ padding: '4px 8px', fontSize: '11px', whiteSpace: 'nowrap' }}
                      onClick={() => setCurrentCS(prev => ({ ...prev, img: '' }))}
                    >
                      Remove
                    </button>
                  )}
                </div>
              </label>
            </div>

            {currentCS.img && (
              <div style={{ display: 'flex', justifyContent: 'center', margin: '10px 0 14px 0' }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={currentCS.img}
                  alt="Garment Style"
                  title="Click to open full picture"
                  onClick={() => setIsImgOpen(true)}
                  style={{
                    maxHeight: '150px',
                    maxWidth: '240px',
                    objectFit: 'contain',
                    border: '1px solid #cbd5e1',
                    borderRadius: '6px',
                    padding: '4px',
                    background: '#fff',
                    cursor: 'pointer'
                  }}
                />
              </div>
            )}

            {/* Sections Breakdown */}
            {(currentCS.sec || []).map((sec, sIdx) => {
              const subTot = sectionSubtotal(sec);
              return (
                <div key={sIdx} style={{ marginTop: '12px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
                    <h4 style={{ margin: 0, color: 'var(--ac)', textTransform: 'uppercase' }}>
                      {sec.n}
                    </h4>
                    <button
                      type="button"
                      className="l np"
                      style={{ padding: '2px 8px', fontSize: '11px' }}
                      onClick={() => handleAddItem(sIdx)}
                    >
                      + Add Item
                    </button>
                  </div>

                  <table className="qdt">
                    <thead>
                      <tr>
                        <th>Component Description</th>
                        <th style={{ width: '80px' }}>Unit</th>
                        <th style={{ width: '90px' }}>Consumption</th>
                        <th style={{ width: '80px' }}>Wastage %</th>
                        <th style={{ width: '90px' }}>Rate ({currentCS.qc})</th>
                        <th style={{ width: '100px', textAlign: 'right' }}>Amount ({currentCS.qc})</th>
                        <th className="np" style={{ width: '40px' }}></th>
                      </tr>
                    </thead>
                    <tbody>
                      {sec.it.map((it, iIdx) => (
                        <tr key={iIdx}>
                          <td>
                            <input
                              value={it.n}
                              onChange={e => handleItemChange(sIdx, iIdx, 'n', e.target.value)}
                            />
                          </td>
                          <td>
                            <input
                              value={it.u}
                              style={{ width: '60px' }}
                              onChange={e => handleItemChange(sIdx, iIdx, 'u', e.target.value)}
                            />
                          </td>
                          <td>
                            <input
                              type="number"
                              step="any"
                              value={it.q}
                              onChange={e => handleItemChange(sIdx, iIdx, 'q', parseFloat(e.target.value) || 0)}
                            />
                          </td>
                          <td>
                            <input
                              type="number"
                              step="any"
                              value={it.w}
                              onChange={e => handleItemChange(sIdx, iIdx, 'w', parseFloat(e.target.value) || 0)}
                            />
                          </td>
                          <td>
                            <input
                              type="number"
                              step="any"
                              value={it.r}
                              onChange={e => handleItemChange(sIdx, iIdx, 'r', parseFloat(e.target.value) || 0)}
                            />
                          </td>
                          <td style={{ textAlign: 'right', fontWeight: 600 }}>
                            {currentCS.qc} {fmt(lineAmount(it))}
                          </td>
                          <td className="np" style={{ textAlign: 'center' }}>
                            <a
                              className="lk"
                              style={{ color: 'var(--er)' }}
                              onClick={() => handleRemoveItem(sIdx, iIdx)}
                            >
                              ✕
                            </a>
                          </td>
                        </tr>
                      ))}
                      <tr className="t">
                        <td colSpan={5}><b>Subtotal - {sec.n}</b></td>
                        <td style={{ textAlign: 'right' }}>
                          <b>{currentCS.qc} {fmt(subTot)}</b>
                        </td>
                        <td className="np"></td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              );
            })}

            {/* Overheads & Margin Controls */}
            <div className="g np" style={{ marginTop: '16px' }}>
              <label>
                Factory / Sourcing Overheads %
                <input
                  type="number"
                  step="0.5"
                  value={currentCS.oh}
                  onChange={e => setCurrentCS({ ...currentCS, oh: parseFloat(e.target.value) || 0 })}
                />
              </label>
              <label>
                {isTrading ? 'Target Profit Margin %' : 'Commission %'}
                <input
                  type="number"
                  step="0.5"
                  value={isTrading ? (currentCS.mg ?? 10) : (currentCS.cm ?? 5)}
                  onChange={e => {
                    const valN = parseFloat(e.target.value) || 0;
                    if (isTrading) setCurrentCS({ ...currentCS, mg: valN, pf: valN });
                    else setCurrentCS({ ...currentCS, cm: valN, pf: valN });
                  }}
                />
              </label>
              <label>
                Target Buyer Price ({currentCS.qc})
                <input
                  type="number"
                  step="0.01"
                  value={currentCS.tp || ''}
                  onChange={e => setCurrentCS({ ...currentCS, tp: parseFloat(e.target.value) || 0 })}
                />
              </label>
            </div>

            {/* Final Cost Summary Card */}
            <div className="wb" style={{ marginTop: '14px' }}>
              <div>
                <b>{currentCS.qc} {fmt(baseCost)}</b>
                <span>DIRECT COST / PC</span>
              </div>
              <div>
                <b>{currentCS.qc} {fmt(overheadAmount)}</b>
                <span>OVERHEADS ({currentCS.oh}%)</span>
              </div>
              <div>
                <b>{currentCS.qc} {fmt(profitAmount)}</b>
                <span>PROFIT / MARGIN</span>
              </div>
              <div>
                <b style={{ color: 'var(--ac)' }}>{currentCS.qc} {fmt(quotedPrice)}</b>
                <span>QUOTED GARMENT PRICE</span>
              </div>
              <div>
                <b>{currentCS.qc} {fmt(quotedPrice * currentCS.qty)}</b>
                <span>TOTAL ORDER VALUE</span>
              </div>
            </div>

            {currentCS.tp && (
              <div style={{ textAlign: 'right', marginTop: '6px', fontWeight: 600 }}>
                Target Price: {currentCS.qc} {fmt(currentCS.tp)} — Difference:{' '}
                <span style={{ color: targetDiff > 0 ? 'var(--er)' : 'var(--ok)' }}>
                  {targetDiff > 0 ? `+${fmt(targetDiff)} Above Target` : `${fmt(targetDiff)} Within Target`}
                </span>
              </div>
            )}
          </div>
        </div>
      ) : (
        /* Saved Cost Sheets Directory */
        <div>
          <PrintLetterhead title="Cost Sheets Directory" />
          <div className="tw">
          <table>
            <thead>
              <tr>
                <th>Ref #</th>
                <th>Style</th>
                <th>Buyer</th>
                <th>Season</th>
                <th>Factory</th>
                <th>Quantity</th>
                <th>Quoted Unit Price</th>
                <th>Total Value</th>
                <th className="np actions-col">Actions</th>
              </tr>
            </thead>
            <tbody>
              {costSheets.map(cs => {
                const subT = (cs.sec || []).reduce((s, sc) => s + sectionSubtotal(sc), 0);
                const ohA = (subT * (Number(cs.oh) || 0)) / 100;
                const prfA = ((subT + ohA) * (Number(cs.pf) || 10)) / 100;
                const price = subT + ohA + prfA;
                return (
                  <tr key={cs.id || cs.ref}>
                    <td><b>{cs.ref}</b></td>
                    <td>{cs.style}</td>
                    <td>{cs.buyer}</td>
                    <td>{cs.season || '-'}</td>
                    <td>{cs.fac || '-'}</td>
                    <td>{fmt(cs.qty)} pcs</td>
                    <td><b>{cs.qc} {fmt(price)}</b></td>
                    <td>{cs.qc} {fmt(price * cs.qty)}</td>
                    <td className="np actions-col">
                      <a
                        className="lk"
                        onClick={() => {
                          setCurrentCS(cs);
                          setActiveTab('editor');
                        }}
                      >
                        Open / Edit
                      </a>
                      {' · '}
                      <a
                        className="lk"
                        style={{ color: 'var(--er)' }}
                        onClick={() => {
                          if (confirm(`Remove cost sheet ${cs.ref}?`)) {
                            onDeleteCostSheet(cs.id);
                          }
                        }}
                      >
                        Delete
                      </a>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          </div>
        </div>
      )}
      {isImgOpen && currentCS.img && (
        <div
          className="np"
          onClick={() => setIsImgOpen(false)}
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0,0,0,0.75)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 9999,
            padding: '24px'
          }}
        >
          <div
            onClick={e => e.stopPropagation()}
            style={{
              position: 'relative',
              background: '#fff',
              padding: '12px',
              borderRadius: '10px',
              maxWidth: '90vw',
              maxHeight: '90vh',
              boxShadow: '0 20px 50px rgba(0,0,0,0.4)'
            }}
          >
            <button
              type="button"
              onClick={() => setIsImgOpen(false)}
              style={{
                position: 'absolute',
                top: '8px',
                right: '8px',
                padding: '4px 10px',
                fontSize: '12px'
              }}
            >
              ✕ Close
            </button>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={currentCS.img}
              alt="Garment Style Full Preview"
              style={{
                maxWidth: '85vw',
                maxHeight: '82vh',
                objectFit: 'contain',
                display: 'block'
              }}
            />
          </div>
        </div>
      )}
    </div>
  );
}