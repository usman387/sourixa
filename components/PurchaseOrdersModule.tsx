'use client';

import React, { useState, useEffect } from 'react';
import { Buyer, Factory, PurchaseOrder } from '@/lib/types';
import { fmt, qty, val, earn, sizes, cq, ftTxt, fmtDate } from '@/lib/utils';
import PrintLetterhead from './PrintLetterhead';

interface PurchaseOrdersModuleProps {
  pos: PurchaseOrder[];
  buyers: Buyer[];
  factories: Factory[];
  selectedPO: string;
  onSelectPO: (poNo: string) => void;
  onSavePO: (po: Partial<PurchaseOrder>) => void;
  onDeletePO: (poNo: string) => void;
  tcTemplate: string;
  onUpdateTC: (tc: string) => void;
  fabrics: Record<string, any>;
}

function parseFabricWeight(fg?: string): { value: string; unit: 'GSM' | 'OZ' } {
  const raw = String(fg || '').trim();
  const match = raw.match(/^(.*?)\s*(GSM|OZ)$/i);
  if (match) {
    return {
      value: match[1].trim(),
      unit: match[2].toUpperCase() === 'OZ' ? 'OZ' : 'GSM'
    };
  }
  return { value: raw, unit: 'GSM' };
}

function buildFabricWeight(value: string, unit: 'GSM' | 'OZ'): string {
  const trimmed = value.trim();
  return trimmed ? `${trimmed} ${unit}` : '';
}

function formatFabricWeight(fg?: string): string {
  const raw = String(fg || '').trim();
  if (!raw) return '';
  if (/\b(GSM|OZ)\b/i.test(raw)) return raw;
  return `${raw} GSM`;
}

export default function PurchaseOrdersModule({
  pos,
  buyers,
  factories,
  selectedPO,
  onSelectPO,
  onSavePO,
  onDeletePO,
  tcTemplate,
  onUpdateTC,
  fabrics
}: PurchaseOrdersModuleProps) {
  const [viewMode, setViewMode] = useState<'list' | 'view' | 'amend'>('list');
  const [isNewOpen, setIsNewOpen] = useState(false);
  const [showEditTC, setShowEditTC] = useState(false);
  const [tcText, setTcText] = useState(tcTemplate);

  // New PO State
  const defaultNextNo = `PO-2026-${String(pos.length + 1).padStart(3, '0')}`;
  const [newPO, setNewPO] = useState<Partial<PurchaseOrder>>({
    no: defaultNextNo,
    model: 'Trading',
    b: buyers[0]?.id || '',
    f: factories[0]?.id || '',
    season: buyers[0]?.season || 'SS27',
    style: '',
    desc: '',
    range: 'XS TO XXL',
    bp: 0,
    fp: 0,
    pct: 0,
    cb: 'Buyer',
    pct2: 0,
    fdel: '',
    fterm: factories[0]?.pterm || '',
    fship: factories[0]?.ship || '',
    cpt: buyers[0]?.pterm || '',
    csd: '',
    status: 'Open',
    cur: buyers[0]?.cur || 'USD',
    fc: 'FAB-1001',
    fn: '100% Cotton',
    fk: 'Single Jersey',
    fg: '180 GSM'
  });

  // Saved Fabric Codes library (persisted in localStorage for future POs)
  const [savedFabrics, setSavedFabrics] = useState<Record<string, { fn: string; fk: string; fg: string }>>(() => {
    const map: Record<string, { fn: string; fk: string; fg: string }> = { ...(fabrics || {}) };
    pos.forEach(p => {
      if (p.fc) {
        map[p.fc] = { fn: p.fn || '', fk: p.fk || '', fg: p.fg || '' };
      }
    });
    return map;
  });

  useEffect(() => {
    try {
      const raw = localStorage.getItem('sourix_fabrics_v1');
      if (raw) {
        const parsed = JSON.parse(raw);
        setSavedFabrics(prev => ({ ...parsed, ...prev }));
      }
    } catch (e) {}
  }, []);

  const persistFabric = (fc?: string, fn?: string, fk?: string, fg?: string) => {
    const code = (fc || '').trim();
    if (!code) return;
    setSavedFabrics(prev => {
      const next = { ...prev, [code]: { fn: fn || '', fk: fk || '', fg: fg || '' } };
      try {
        localStorage.setItem('sourix_fabrics_v1', JSON.stringify(next));
      } catch (e) {}
      return next;
    });
  };

  const [coloursInput, setColoursInput] = useState('Navy, Sand');
  const [sizeRangeInput, setSizeRangeInput] = useState('XS TO XXL');
  const [matrixCells, setMatrixCells] = useState<Record<string, Record<string, number>>>({});

  // Active PO for viewing
  const activePO = pos.find(p => p.no === selectedPO) || pos[0];
  const activeBuyer = buyers.find(b => b.id === activePO?.b) || buyers[0];
  const activeFactory = factories.find(f => f.id === activePO?.f) || factories[0];

  // Helper for Building matrix
  const handleBuildMatrix = () => {
    const cols = coloursInput.split(',').map(c => c.trim()).filter(Boolean);
    const szs = sizes(sizeRangeInput);
    if (!cols.length || !szs.length) {
      alert('Please enter at least one colour and a valid size range');
      return;
    }
    const newCells: Record<string, Record<string, number>> = {};
    cols.forEach(c => {
      newCells[c] = {};
      szs.forEach(s => {
        newCells[c][s] = matrixCells[c]?.[s] ?? 0;
      });
    });
    setMatrixCells(newCells);
  };

  const handleCellChange = (c: string, s: string, valNum: number) => {
    setMatrixCells(prev => ({
      ...prev,
      [c]: {
        ...(prev[c] || {}),
        [s]: Math.max(0, valNum)
      }
    }));
  };

  const calculateMatrixTotal = () => {
    let tot = 0;
    Object.keys(matrixCells).forEach(c => {
      Object.keys(matrixCells[c] || {}).forEach(s => {
        tot += Number(matrixCells[c][s]) || 0;
      });
    });
    return tot;
  };

  const handleCreatePOSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPO.no || !newPO.style || !newPO.fdel || !newPO.bp) {
      alert('Please fill PO number, style, delivery date and buyer price');
      return;
    }
    if (Object.keys(matrixCells).length === 0 || calculateMatrixTotal() === 0) {
      alert('Please build size matrix and ensure quantities are entered');
      return;
    }

    persistFabric(newPO.fc, newPO.fn, newPO.fk, newPO.fg);

    onSavePO({
      ...newPO,
      cells: matrixCells,
      range: sizeRangeInput,
      date: new Date().toISOString().slice(0, 10),
      rev: 0
    });

    const createdNo = newPO.no!;
    const nextDefaultNo = `PO-2026-${String(pos.length + 2).padStart(3, '0')}`;
    setNewPO({
      no: nextDefaultNo,
      model: 'Trading',
      b: buyers[0]?.id || '',
      f: factories[0]?.id || '',
      season: buyers[0]?.season || 'SS27',
      style: '',
      desc: '',
      range: 'XS TO XXL',
      bp: 0,
      fp: 0,
      pct: 0,
      cb: 'Buyer',
      pct2: 0,
      fdel: '',
      fterm: factories[0]?.pterm || '',
      fship: factories[0]?.ship || '',
      cpt: buyers[0]?.pterm || '',
      csd: '',
      status: 'Open',
      cur: buyers[0]?.cur || 'USD',
      fc: '',
      fn: '',
      fk: '',
      fg: ''
    });
    setColoursInput('Navy, Sand');
    setSizeRangeInput('XS TO XXL');
    setMatrixCells({});

    setIsNewOpen(false);
    onSelectPO(createdNo);
    setViewMode('view');
  };

  // Amend State
  const [amendPO, setAmendPO] = useState<Partial<PurchaseOrder>>({});
  const [amendColours, setAmendColours] = useState('');
  const [amendRange, setAmendRange] = useState('');
  const [amendCells, setAmendCells] = useState<Record<string, Record<string, number>>>({});

  const startAmend = (poObj?: PurchaseOrder) => {
    const target = poObj || activePO;
    if (!target) return;
    setAmendPO({ ...target });
    setAmendColours(Object.keys(target.cells || {}).join(', '));
    setAmendRange(target.range);
    setAmendCells(JSON.parse(JSON.stringify(target.cells || {})));
    setViewMode('amend');
  };

  const handleAmendMatrixRebuild = () => {
    const cols = amendColours.split(',').map(c => c.trim()).filter(Boolean);
    const szs = sizes(amendRange);
    const updated: Record<string, Record<string, number>> = {};
    cols.forEach(c => {
      updated[c] = {};
      szs.forEach(s => {
        updated[c][s] = amendCells[c]?.[s] ?? 0;
      });
    });
    setAmendCells(updated);
  };

  const handleSaveAmend = (e: React.FormEvent) => {
    e.preventDefault();
    persistFabric(amendPO.fc, amendPO.fn, amendPO.fk, amendPO.fg);
    onSavePO({
      ...activePO,
      ...amendPO,
      cells: amendCells,
      range: amendRange,
      rev: (activePO.rev || 0) + 1
    });
    setViewMode('view');
  };

  return (
    <div>
      <div className="np" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
        <h2>Purchase Orders (POs)</h2>
        <div style={{ display: 'flex', gap: '8px' }}>
          {viewMode !== 'list' && (
            <button className="l" onClick={() => setViewMode('list')}>
              📋 PO Directory
            </button>
          )}
          {activePO && viewMode !== 'view' && (
            <button className="l" onClick={() => setViewMode('view')}>
              📄 View Document ({activePO.no})
            </button>
          )}
        </div>
      </div>

      {/* 1. DIRECTORY LIST VIEW */}
      {viewMode === 'list' && (
        <div className="po-dir-print-wrap">
          <style>{`
            .po-dir-table {
              width: 100%;
              border-collapse: collapse;
            }
            .po-dir-table th,
            .po-dir-table td {
              vertical-align: middle;
            }
            .po-dir-table .po-nowrap {
              white-space: nowrap;
            }
            .po-dir-table .po-num {
              white-space: nowrap;
              text-align: right;
              font-variant-numeric: tabular-nums;
            }
            .po-dir-table .po-status-pill {
              display: inline-block;
              white-space: nowrap;
              word-break: keep-all;
              padding: 3px 9px;
              line-height: 1.2;
            }
            .po-dir-table .po-wrap-name {
              white-space: normal;
              word-break: normal;
              overflow-wrap: break-word;
            }
            @media print {
              @page poDirLandscape {
                size: A4 landscape;
                margin: 8mm;
              }
              .po-dir-print-wrap {
                page: poDirLandscape;
                width: 100%;
              }
              .po-dir-print-wrap .tw {
                overflow: visible !important;
                border: none !important;
                box-shadow: none !important;
              }
              .po-dir-table {
                width: 100% !important;
                table-layout: auto !important;
                font-size: 9px !important;
              }
              .po-dir-table th,
              .po-dir-table td {
                padding: 5px 6px !important;
                word-break: normal !important;
                overflow-wrap: normal !important;
              }
              .po-dir-table th {
                white-space: nowrap !important;
                font-size: 8.5px !important;
              }
              .po-dir-table .po-nowrap,
              .po-dir-table .po-num {
                white-space: nowrap !important;
              }
              .po-dir-table .po-wrap-name {
                white-space: normal !important;
                overflow-wrap: break-word !important;
              }
              .po-dir-table .po-status-pill {
                white-space: nowrap !important;
                padding: 2px 8px !important;
                font-size: 8.5px !important;
              }
            }
          `}</style>
          <PrintLetterhead title="Purchase Orders Directory" />
          <details open={isNewOpen} onToggle={e => setIsNewOpen((e.target as HTMLDetailsElement).open)}>
            <summary>+ Generate New Purchase Order</summary>
            <form onSubmit={handleCreatePOSubmit} style={{ marginTop: '12px' }}>
              <div className="g">
                <label>
                  PO No.*
                  <input
                    type="text"
                    value={newPO.no || ''}
                    onChange={e => setNewPO({ ...newPO, no: e.target.value })}
                    required
                  />
                </label>
                <label>
                  Business Model
                  <select
                    value={newPO.model || 'Trading'}
                    onChange={e => setNewPO({ ...newPO, model: e.target.value as any })}
                  >
                    <option value="Trading">Trading</option>
                    <option value="Commission">Commission</option>
                  </select>
                </label>
                <label>
                  Customer*
                  <select
                    value={newPO.b || ''}
                    onChange={e => {
                      const bObj = buyers.find(b => b.id === e.target.value);
                      setNewPO({
                        ...newPO,
                        b: e.target.value,
                        cur: bObj?.cur || 'USD',
                        season: bObj?.season || newPO.season,
                        cpt: bObj?.pterm || ''
                      });
                    }}
                    required
                  >
                    {buyers.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
                  </select>
                </label>
                <label>
                  Factory / Supplier*
                  <select
                    value={newPO.f || ''}
                    onChange={e => {
                      const fObj = factories.find(f => f.id === e.target.value);
                      setNewPO({
                        ...newPO,
                        f: e.target.value,
                        fterm: fObj?.pterm || '',
                        fship: fObj?.ship || ''
                      });
                    }}
                    required
                  >
                    {factories.map(f => <option key={f.id} value={f.id}>{f.name}</option>)}
                  </select>
                </label>
                <label>
                  Season
                  <input
                    type="text"
                    value={newPO.season || ''}
                    onChange={e => setNewPO({ ...newPO, season: e.target.value })}
                  />
                </label>
                <label>
                  Style / Article No.*
                  <input
                    type="text"
                    value={newPO.style || ''}
                    onChange={e => setNewPO({ ...newPO, style: e.target.value })}
                    required
                  />
                </label>
                <label>
                  Garment Description
                  <input
                    type="text"
                    value={newPO.desc || ''}
                    onChange={e => setNewPO({ ...newPO, desc: e.target.value })}
                  />
                </label>
                <label>
                  Buyer Price ({newPO.cur})*
                  <input
                    type="number"
                    step="0.01"
                    value={newPO.bp || ''}
                    onChange={e => setNewPO({ ...newPO, bp: parseFloat(e.target.value) || 0 })}
                    required
                  />
                </label>
                <label>
                  Factory Price ({newPO.cur}){newPO.model === 'Trading' ? '*' : ''}
                  <input
                    type="number"
                    step="0.01"
                    value={newPO.fp || ''}
                    onChange={e => setNewPO({ ...newPO, fp: parseFloat(e.target.value) || 0 })}
                    required={newPO.model === 'Trading'}
                  />
                </label>

                {newPO.model === 'Commission' && (
                  <>
                    <label>
                      Commission Charged From
                      <select
                        value={newPO.cb || 'Buyer'}
                        onChange={e => setNewPO({ ...newPO, cb: e.target.value as any })}
                      >
                        <option value="Buyer">Buyer</option>
                        <option value="Supplier">Supplier</option>
                        <option value="Both">Both</option>
                      </select>
                    </label>
                    <label>
                      {newPO.cb === 'Supplier' ? 'Supplier Commission %' : 'Buyer Commission %'}
                      <input
                        type="number"
                        step="0.1"
                        value={newPO.cb === 'Supplier' ? (newPO.pct2 || newPO.pct || '') : (newPO.pct || '')}
                        onChange={e => {
                          const v = parseFloat(e.target.value) || 0;
                          if (newPO.cb === 'Supplier') {
                            setNewPO({ ...newPO, pct: v, pct2: v });
                          } else {
                            setNewPO({ ...newPO, pct: v });
                          }
                        }}
                      />
                    </label>
                    {newPO.cb === 'Both' && (
                      <label>
                        Supplier Commission %
                        <input
                          type="number"
                          step="0.1"
                          value={newPO.pct2 || ''}
                          onChange={e => setNewPO({ ...newPO, pct2: parseFloat(e.target.value) || 0 })}
                        />
                      </label>
                    )}
                  </>
                )}

                <label>
                  Factory Delivery Date*
                  <input
                    type="date"
                    value={newPO.fdel || ''}
                    onChange={e => setNewPO({ ...newPO, fdel: e.target.value })}
                    required
                  />
                </label>
                <label>
                  Factory Payment Term
                  <input
                    type="text"
                    value={newPO.fterm || ''}
                    onChange={e => setNewPO({ ...newPO, fterm: e.target.value })}
                  />
                </label>
                <label>
                  Factory Ship Mode
                  <input
                    type="text"
                    value={newPO.fship || ''}
                    onChange={e => setNewPO({ ...newPO, fship: e.target.value })}
                  />
                </label>
                <label>
                  Customer Ship Date
                  <input
                    type="date"
                    value={newPO.csd || ''}
                    onChange={e => setNewPO({ ...newPO, csd: e.target.value })}
                  />
                </label>

                {/* Fabric Information */}
                <label>
                  Fabric Code
                  <input
                    type="text"
                    list="fabric-codes-list"
                    value={newPO.fc || ''}
                    onChange={e => {
                      const code = e.target.value;
                      const match = savedFabrics[code];
                      if (match) {
                        setNewPO({
                          ...newPO,
                          fc: code,
                          fn: match.fn || newPO.fn,
                          fk: match.fk || newPO.fk,
                          fg: match.fg || newPO.fg
                        });
                      } else {
                        setNewPO({ ...newPO, fc: code });
                      }
                    }}
                  />
                  <datalist id="fabric-codes-list">
                    {Object.keys(savedFabrics).map(code => (
                      <option key={code} value={code}>
                        {savedFabrics[code].fn} {savedFabrics[code].fk} {savedFabrics[code].fg ? formatFabricWeight(savedFabrics[code].fg) : ''}
                      </option>
                    ))}
                  </datalist>
                </label>
                <label>
                  Fabric Content
                  <input
                    type="text"
                    value={newPO.fn || ''}
                    onChange={e => setNewPO({ ...newPO, fn: e.target.value })}
                  />
                </label>
                <label>
                  Fabric Knit / Construction
                  <input
                    type="text"
                    value={newPO.fk || ''}
                    onChange={e => setNewPO({ ...newPO, fk: e.target.value })}
                  />
                </label>
                <label>
                  Fabric Weight
                  <div style={{ display: 'flex', alignItems: 'stretch', width: '100%' }}>
                    <input
                      type="text"
                      placeholder="e.g. 180 or 12"
                      value={parseFabricWeight(newPO.fg).value}
                      onChange={e => {
                        const { unit } = parseFabricWeight(newPO.fg);
                        setNewPO({ ...newPO, fg: buildFabricWeight(e.target.value, unit) });
                      }}
                      style={{
                        flex: 1,
                        minWidth: 0,
                        borderTopRightRadius: 0,
                        borderBottomRightRadius: 0,
                        borderRight: 'none'
                      }}
                    />
                    <select
                      aria-label="Fabric Weight Unit"
                      value={parseFabricWeight(newPO.fg).unit}
                      onChange={e => {
                        const unit = e.target.value === 'OZ' ? 'OZ' : 'GSM';
                        const { value } = parseFabricWeight(newPO.fg);
                        setNewPO({ ...newPO, fg: buildFabricWeight(value, unit) });
                      }}
                      style={{
                        width: '78px',
                        flexShrink: 0,
                        borderTopLeftRadius: 0,
                        borderBottomLeftRadius: 0,
                        fontWeight: 600,
                        cursor: 'pointer'
                      }}
                    >
                      <option value="GSM">GSM</option>
                      <option value="OZ">OZ</option>
                    </select>
                  </div>
                </label>
              </div>

              {/* Matrix Definition */}
              <div style={{ background: 'var(--bg)', padding: '12px', borderRadius: '6px', margin: '14px 0' }}>
                <h4 style={{ margin: '0 0 8px', color: 'var(--ac)' }}>Size &amp; Quantity Breakdown Matrix</h4>
                <div className="g">
                  <label>
                    Colours (Comma separated)
                    <input
                      type="text"
                      value={coloursInput}
                      onChange={e => setColoursInput(e.target.value)}
                    />
                  </label>
                  <label>
                    Size Range (e.g. XS TO XXL or 28 TO 40)
                    <input
                      type="text"
                      value={sizeRangeInput}
                      onChange={e => setSizeRangeInput(e.target.value)}
                    />
                  </label>
                </div>
                <button type="button" className="l" onClick={handleBuildMatrix}>
                  🔨 Build Size Matrix Grid
                </button>

                {/* Render Grid */}
                {Object.keys(matrixCells).length > 0 && (
                  <div className="tw" style={{ marginTop: '10px' }}>
                    <table>
                      <thead>
                        <tr>
                          <th>Colour</th>
                          {sizes(sizeRangeInput).map(s => <th key={s}>{s}</th>)}
                          <th>Total</th>
                        </tr>
                      </thead>
                      <tbody>
                        {Object.keys(matrixCells).map(c => {
                          const colTotal = sizes(sizeRangeInput).reduce(
                            (a, s) => a + (Number(matrixCells[c]?.[s]) || 0),
                            0
                          );
                          return (
                            <tr key={c}>
                              <td><b>{c}</b></td>
                              {sizes(sizeRangeInput).map(s => (
                                <td key={s}>
                                  <input
                                    type="number"
                                    min="0"
                                    placeholder="0"
                                    style={{ width: '70px', padding: '3px' }}
                                    value={matrixCells[c]?.[s] ? matrixCells[c][s] : ''}
                                    onChange={e => handleCellChange(c, s, e.target.value === '' ? 0 : parseInt(e.target.value, 10) || 0)}
                                  />
                                </td>
                              ))}
                              <td><b>{colTotal}</b></td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '8px', padding: '8px 12px', background: '#f1f5f9', borderRadius: '6px', flexWrap: 'wrap', gap: '12px' }}>
                      <span><b>Total Pieces:</b> {calculateMatrixTotal()} pcs</span>
                      <span><b>Buyer Value:</b> {newPO.cur} {fmt(calculateMatrixTotal() * (Number(newPO.bp) || 0))}</span>
                      <span>
                        <b>{newPO.model === 'Commission' ? 'Auto Commission:' : 'Estimated Margin:'}</b>{' '}
                        <span style={{ color: 'var(--ok)', fontWeight: 700 }}>
                          {newPO.cur}{' '}
                          {fmt(
                            earn({
                              ...(newPO as PurchaseOrder),
                              cells: matrixCells
                            })
                          )}
                        </span>
                      </span>
                    </div>
                  </div>
                )}
              </div>

              <div>
                <button type="submit" className="s">
                  💾 Save and Create PO
                </button>
              </div>
            </form>
          </details>

          <h3 className="np">All Purchase Orders</h3>
          <div className="tw">
            <table className="po-dir-table">
              <thead>
                <tr>
                  <th className="po-nowrap">PO #</th>
                  <th className="po-nowrap">Model</th>
                  <th>Customer</th>
                  <th>Factory</th>
                  <th className="po-nowrap">Style</th>
                  <th className="po-num">Total Qty</th>
                  <th className="po-num">Buyer Value</th>
                  <th className="po-num">Factory Cost</th>
                  <th className="po-num">Earning</th>
                  <th className="po-nowrap">Ex-Factory</th>
                  <th className="po-nowrap" style={{ textAlign: 'center' }}>Status</th>
                  <th className="np actions-col po-nowrap">Actions</th>
                </tr>
              </thead>
              <tbody>
                {pos.map(p => {
                  const bName = buyers.find(b => b.id === p.b)?.name || p.b;
                  const fName = factories.find(f => f.id === p.f)?.name || p.f;
                  const q = qty(p);
                  const v = val(p);
                  const e = earn(p);
                  return (
                    <tr key={p.no}>
                      <td className="po-nowrap"><b>{p.no}</b></td>
                      <td className="po-nowrap">{p.model}</td>
                      <td className="po-wrap-name">{bName}</td>
                      <td className="po-wrap-name">{fName}</td>
                      <td className="po-nowrap">{p.style}</td>
                      <td className="po-num">{fmt(q)}</td>
                      <td className="po-num">${fmt(v)}</td>
                      <td className="po-num">{p.model === 'Trading' ? `$${fmt(q * p.fp)}` : '-'}</td>
                      <td className="po-num"><b style={{ color: 'var(--ok)' }}>${fmt(e)}</b></td>
                      <td className="po-nowrap">{fmtDate(p.fdel)}</td>
                      <td className="po-nowrap" style={{ textAlign: 'center' }}>
                        <span className={`p po-status-pill ${p.status === 'Shipped' ? 'ok' : p.status === 'Open' ? 'wn' : 'er'}`}>
                          {p.status}
                        </span>
                      </td>
                      <td className="np actions-col po-nowrap">
                        <a
                          className="lk"
                          onClick={() => {
                            onSelectPO(p.no);
                            setViewMode('view');
                          }}
                        >
                          View
                        </a>
                        {' · '}
                        <a
                          className="lk"
                          onClick={() => {
                            onSelectPO(p.no);
                            startAmend(p);
                          }}
                        >
                          Edit
                        </a>
                        {' · '}
                        <a
                          className="lk"
                          style={{ color: 'var(--er)' }}
                          onClick={() => {
                            if (confirm(`Are you sure you want to delete PO ${p.no}?`)) {
                              onDeletePO(p.no);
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

      {/* 2. AMEND VIEW */}
      {viewMode === 'amend' && activePO && (
        <div className="doc">
          <h3>Edit Purchase Order {activePO.no} (Revision #{activePO.rev + 1})</h3>
          <form onSubmit={handleSaveAmend}>
            <div className="g">
              <label>
                Season
                <input
                  type="text"
                  value={amendPO.season || ''}
                  onChange={e => setAmendPO({ ...amendPO, season: e.target.value })}
                />
              </label>
              <label>
                Style No.
                <input
                  type="text"
                  value={amendPO.style || ''}
                  onChange={e => setAmendPO({ ...amendPO, style: e.target.value })}
                />
              </label>
              <label>
                Description
                <input
                  type="text"
                  value={amendPO.desc || ''}
                  onChange={e => setAmendPO({ ...amendPO, desc: e.target.value })}
                />
              </label>
              <label>
                Buyer Price ({activePO.cur})
                <input
                  type="number"
                  step="0.01"
                  value={amendPO.bp || ''}
                  onChange={e => setAmendPO({ ...amendPO, bp: parseFloat(e.target.value) || 0 })}
                />
              </label>
              <label>
                Factory Price ({activePO.cur})
                <input
                  type="number"
                  step="0.01"
                  value={amendPO.fp || ''}
                  onChange={e => setAmendPO({ ...amendPO, fp: parseFloat(e.target.value) || 0 })}
                />
              </label>
              <label>
                Factory Delivery Date
                <input
                  type="date"
                  value={amendPO.fdel || ''}
                  onChange={e => setAmendPO({ ...amendPO, fdel: e.target.value })}
                />
              </label>
              <label>
                Factory Payment Term
                <input
                  type="text"
                  value={amendPO.fterm || ''}
                  onChange={e => setAmendPO({ ...amendPO, fterm: e.target.value })}
                />
              </label>
              <label>
                Status
                <select
                  value={amendPO.status || 'Open'}
                  onChange={e => setAmendPO({ ...amendPO, status: e.target.value as any })}
                >
                  <option value="Open">Open</option>
                  <option value="Shipped">Shipped</option>
                  <option value="Closed">Closed</option>
                </select>
              </label>
              <label>
                Fabric Code
                <input
                  type="text"
                  list="amend-fabric-codes-list"
                  value={amendPO.fc || ''}
                  onChange={e => {
                    const code = e.target.value;
                    const match = savedFabrics[code];
                    if (match) {
                      setAmendPO({
                        ...amendPO,
                        fc: code,
                        fn: match.fn || amendPO.fn,
                        fk: match.fk || amendPO.fk,
                        fg: match.fg || amendPO.fg
                      });
                    } else {
                      setAmendPO({ ...amendPO, fc: code });
                    }
                  }}
                />
                <datalist id="amend-fabric-codes-list">
                  {Object.keys(savedFabrics).map(code => (
                    <option key={code} value={code}>
                      {savedFabrics[code].fn} {savedFabrics[code].fk} {savedFabrics[code].fg ? formatFabricWeight(savedFabrics[code].fg) : ''}
                    </option>
                  ))}
                </datalist>
              </label>
              <label>
                Fabric Content
                <input
                  type="text"
                  value={amendPO.fn || ''}
                  onChange={e => setAmendPO({ ...amendPO, fn: e.target.value })}
                />
              </label>
              <label>
                Fabric Knit / Construction
                <input
                  type="text"
                  value={amendPO.fk || ''}
                  onChange={e => setAmendPO({ ...amendPO, fk: e.target.value })}
                />
              </label>
              <label>
                Fabric Weight
                <div style={{ display: 'flex', alignItems: 'stretch', width: '100%' }}>
                  <input
                    type="text"
                    placeholder="e.g. 180 or 12"
                    value={parseFabricWeight(amendPO.fg).value}
                    onChange={e => {
                      const { unit } = parseFabricWeight(amendPO.fg);
                      setAmendPO({ ...amendPO, fg: buildFabricWeight(e.target.value, unit) });
                    }}
                    style={{
                      flex: 1,
                      minWidth: 0,
                      borderTopRightRadius: 0,
                      borderBottomRightRadius: 0,
                      borderRight: 'none'
                    }}
                  />
                  <select
                    aria-label="Fabric Weight Unit"
                    value={parseFabricWeight(amendPO.fg).unit}
                    onChange={e => {
                      const unit = e.target.value === 'OZ' ? 'OZ' : 'GSM';
                      const { value } = parseFabricWeight(amendPO.fg);
                      setAmendPO({ ...amendPO, fg: buildFabricWeight(value, unit) });
                    }}
                    style={{
                      width: '78px',
                      flexShrink: 0,
                      borderTopLeftRadius: 0,
                      borderBottomLeftRadius: 0,
                      fontWeight: 600,
                      cursor: 'pointer'
                    }}
                  >
                    <option value="GSM">GSM</option>
                    <option value="OZ">OZ</option>
                  </select>
                </div>
              </label>
            </div>

            <div style={{ background: 'var(--bg)', padding: '10px', borderRadius: '6px', margin: '14px 0' }}>
              <h4>Modify Colours &amp; Size Range</h4>
              <div className="g">
                <label>
                  Colours
                  <input
                    type="text"
                    value={amendColours}
                    onChange={e => setAmendColours(e.target.value)}
                  />
                </label>
                <label>
                  Size Range
                  <input
                    type="text"
                    value={amendRange}
                    onChange={e => setAmendRange(e.target.value)}
                  />
                </label>
              </div>
              <button type="button" className="l" onClick={handleAmendMatrixRebuild}>
                Re-apply Matrix Layout
              </button>

              <div className="tw" style={{ marginTop: '10px' }}>
                <table>
                  <thead>
                    <tr>
                      <th>Colour</th>
                      {sizes(amendRange).map(s => <th key={s}>{s}</th>)}
                    </tr>
                  </thead>
                  <tbody>
                    {amendColours.split(',').map(c => c.trim()).filter(Boolean).map(c => (
                      <tr key={c}>
                        <td><b>{c}</b></td>
                        {sizes(amendRange).map(s => (
                          <td key={s}>
                            <input
                              type="number"
                              min="0"
                              placeholder="0"
                              style={{ width: '70px', padding: '3px' }}
                              value={amendCells[c]?.[s] ? amendCells[c][s] : ''}
                              onChange={e => {
                                const valN = e.target.value === '' ? 0 : parseInt(e.target.value, 10) || 0;
                                setAmendCells(prev => ({
                                  ...prev,
                                  [c]: { ...(prev[c] || {}), [s]: valN }
                                }));
                              }}
                            />
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <button type="submit" className="s">
              Save Edit
            </button>
            <button type="button" className="l" onClick={() => setViewMode('view')}>
              Cancel
            </button>
          </form>
        </div>
      )}

      {/* 3. DOCUMENT PRINT / FORMAL VIEW */}
      {viewMode === 'view' && activePO && (
        <div>
          {/* Action Toolbar */}
          <div className="np" style={{ display: 'flex', gap: '10px', alignItems: 'center', marginBottom: '12px', flexWrap: 'wrap' }}>
            <label style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', margin: 0, whiteSpace: 'nowrap' }}>
              <span>Select PO:</span>
              <select
                value={selectedPO}
                onChange={e => onSelectPO(e.target.value)}
                style={{ height: '36px', padding: '0 10px', width: 'auto', minWidth: '210px' }}
              >
                {pos.map(p => <option key={p.no} value={p.no}>{p.no} - {p.style}</option>)}
              </select>
            </label>

            <button onClick={() => window.print()}>
              💾 Save / Print
            </button>

            <button className="s" onClick={() => startAmend(activePO)}>
              ✏️ Edit PO
            </button>

            <label style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '13px' }}>
              <input
                type="checkbox"
                checked={activePO.showRatio || false}
                onChange={e => onSavePO({ ...activePO, showRatio: e.target.checked })}
                style={{ width: 'auto' }}
              />
              Show Size Ratio on Print
            </label>

            <label style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '13px', marginLeft: 'auto' }}>
              PO Status:
              <select
                value={activePO.status}
                onChange={e => onSavePO({ ...activePO, status: e.target.value as any })}
                style={{ width: '110px' }}
              >
                <option value="Open">Open</option>
                <option value="Shipped">Shipped</option>
                <option value="Closed">Closed</option>
              </select>
            </label>
          </div>

          {/* PO Document Box */}
          <div className="doc pdoc">
            <div className="lh">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/logo.png" alt="Sourix Logo" />
              <b>Sourix Sourcing Private Limited</b>
            </div>

            <div className="cqa">
              <div
                style={{
                  textAlign: 'center',
                  fontSize: '18px',
                  fontWeight: 800,
                  color: '#0b2455',
                  textTransform: 'uppercase',
                  letterSpacing: '1px',
                  padding: '6px 0 8px 0',
                  borderBottom: '1.5px solid #0b2455',
                  marginBottom: '12px'
                }}
              >
                PURCHASE ORDER
              </div>

              {/* Header Grid */}
              <table className="pgt">
                <tbody>
                  <tr>
                    <th>PO number</th>
                    <th>PO date</th>
                    <th>Season</th>
                    <th>Currency</th>
                  </tr>
                  <tr>
                    <td><b>{activePO.no}</b></td>
                    <td>{fmtDate(activePO.date)}</td>
                    <td>{activePO.season || '-'}</td>
                    <td>{activePO.cur}</td>
                  </tr>
                  <tr>
                    <th>Factory delivery date</th>
                    <th>Factory payment term</th>
                    <th>Factory ship mode</th>
                    <th>Status</th>
                  </tr>
                  <tr>
                    <td><b>{fmtDate(activePO.fdel)}</b></td>
                    <td>{activePO.fterm}</td>
                    <td>{activePO.fship}</td>
                    <td><span className={`p ${activePO.status === 'Shipped' ? 'ok' : 'wn'}`}>{activePO.status}</span></td>
                  </tr>
                </tbody>
              </table>

              <table className="pgt" style={{ marginTop: '8px' }}>
                <tbody>
                  <tr>
                    <th className="hd" style={{ width: '50%' }}>Customer (Buyer)</th>
                    <th className="hd" style={{ width: '50%' }}>Factory (Supplier)</th>
                  </tr>
                  <tr>
                    <td style={{ verticalAlign: 'top' }}>
                      <b>{activeBuyer.name}</b>
                    </td>
                    <td className="nrm">
                      <b>{activeFactory.name}</b>
                      <br />
                      {activeFactory.addr}, {activeFactory.city}, {activeFactory.country}
                    </td>
                  </tr>
                </tbody>
              </table>

              {/* Style Section */}
              <table className="pgt v" style={{ marginTop: '8px' }}>
                <tbody>
                  <tr>
                    <th>Style No:</th>
                    <td className="big">{activePO.style}</td>
                  </tr>
                  <tr>
                    <th>Description:</th>
                    <td>{activePO.desc || '-'}</td>
                  </tr>
                  {activePO.fc && (
                    <tr>
                      <th>Fabric Detail:</th>
                      <td className="nrm">
                        {activePO.fc} · {activePO.fn} · {activePO.fk} {activePO.fw ? `· ${activePO.fw}` : ''} {activePO.fg ? `· ${formatFabricWeight(activePO.fg)}` : ''}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>

              {/* Matrix Table */}
              <h4 style={{ marginTop: '14px' }}>Quantity Breakdown ({activePO.range})</h4>
              <table className="qdt">
                <thead>
                  <tr>
                    <th>Colour</th>
                    {sizes(activePO.range).map(s => <th key={s}>{s}</th>)}
                    <th>Total</th>
                    {activePO.showRatio && <th>Size Ratio</th>}
                  </tr>
                </thead>
                <tbody>
                  {Object.keys(activePO.cells || {}).map(c => {
                    const cTot = cq(activePO, c);
                    return (
                      <tr key={c}>
                        <td>{c}</td>
                        {sizes(activePO.range).map(s => (
                          <td key={s}>{activePO.cells[c]?.[s] ?? 0}</td>
                        ))}
                        <td><b>{cTot}</b></td>
                        {activePO.showRatio && <td>Ratio</td>}
                      </tr>
                    );
                  })}
                  <tr className="t">
                    <td>Total</td>
                    {sizes(activePO.range).map(s => {
                      const szTot = Object.keys(activePO.cells || {}).reduce(
                        (a, c) => a + (Number(activePO.cells[c]?.[s]) || 0),
                        0
                      );
                      return <td key={s}><b>{szTot}</b></td>;
                    })}
                    <td><b>{qty(activePO)} pcs</b></td>
                    {activePO.showRatio && <td></td>}
                  </tr>
                </tbody>
              </table>

              {/* Price Table */}
              <h4 style={{ marginTop: '14px' }}>Price &amp; Commercial Terms</h4>
              <table className="qdt">
                <thead>
                  <tr>
                    <th>Colour</th>
                    <th>Quantity (pcs)</th>
                    <th>Factory Unit Price</th>
                    <th>Total Amount</th>
                  </tr>
                </thead>
                <tbody>
                  {Object.keys(activePO.cells || {}).map(c => {
                    const cTot = cq(activePO, c);
                    return (
                      <tr key={c}>
                        <td>{c}</td>
                        <td>{fmt(cTot)}</td>
                        <td>{activePO.cur} {fmt(activePO.fp)}</td>
                        <td>{activePO.cur} {fmt(cTot * activePO.fp)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>

              <table className="pgt sm">
                <tbody>
                  <tr>
                    <th>Total Quantity</th>
                    <td>{fmt(qty(activePO))} pcs</td>
                    <th>Total Amount</th>
                    <td className="gt">{activePO.cur} {fmt(qty(activePO) * activePO.fp)}</td>
                  </tr>
                </tbody>
              </table>

              {/* Terms and conditions */}
              <div style={{ marginTop: '18px' }}>
                <h4>Terms &amp; Conditions</h4>
                <div style={{ whiteSpace: 'pre-line', fontSize: '11px', color: '#222', lineHeight: '1.4' }}>
                  {tcTemplate}
                </div>
              </div>

              {/* Signatures */}
              <div className="qsig" style={{ marginTop: '36px' }}>
                <div>
                  ___________________________________________<br />
                  <strong>For Sourix Sourcing Private Limited</strong><br />
                  <span style={{ fontSize: '10px', color: '#666' }}>Authorised Signature</span>
                </div>
                <div>
                  ___________________________________________<br />
                  <strong>Factory Acceptance &amp; Stamp</strong><br />
                  <span style={{ fontSize: '10px', color: '#666' }}>Signature, Stamp &amp; Date</span>
                </div>
              </div>
            </div>
          </div>

          {/* Edit Terms & Conditions Drawer */}
          <div className="np" style={{ marginTop: '14px' }}>
            <details open={showEditTC} onToggle={e => setShowEditTC((e.target as HTMLDetailsElement).open)}>
              <summary>Edit Terms and Conditions Template</summary>
              <textarea
                rows={10}
                value={tcText}
                onChange={e => setTcText(e.target.value)}
                style={{ marginTop: '6px' }}
              />
              <button
                type="button"
                className="s"
                style={{ marginTop: '6px' }}
                onClick={() => {
                  onUpdateTC(tcText);
                  alert('Terms and conditions updated!');
                }}
              >
                Update Terms
              </button>
            </details>
          </div>
        </div>
      )}
    </div>
  );
}