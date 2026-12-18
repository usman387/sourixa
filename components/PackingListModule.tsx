'use client';

import React, { useState, useEffect } from 'react';
import { Buyer, Factory, PurchaseOrder, PackingListStore, CartonGroup } from '@/lib/types';
import { fmt, qty, sizes } from '@/lib/utils';

interface PackingListModuleProps {
  pos: PurchaseOrder[];
  buyers: Buyer[];
  factories: Factory[];
  selectedPO: string;
  onSelectPO: (poNo: string) => void;
  packingMap: Record<string, PackingListStore>;
  onSavePacking: (poNo: string, store: PackingListStore) => void;
}

export default function PackingListModule({
  pos,
  buyers,
  factories,
  selectedPO,
  onSelectPO,
  packingMap,
  onSavePacking
}: PackingListModuleProps) {
  const activePO = pos.find(p => p.no === selectedPO) || pos[0];
  const activeBuyer = buyers.find(b => b.id === activePO?.b) || buyers[0];
  const activeFactory = factories.find(f => f.id === activePO?.f) || factories[0];

  const currentStore: PackingListStore = (activePO ? packingMap[activePO.no] : null) || {
    no: `PL-${activePO?.no?.slice(-3) || '001'}`,
    dt: new Date().toISOString().slice(0, 10),
    fac: `${activeFactory?.name}\n${activeFactory?.addr}, ${activeFactory?.city}`,
    ov: true,
    saved: true,
    g: []
  };

  const [cartonGroups, setCartonGroups] = useState<CartonGroup[]>(currentStore.g || []);
  const [showOrderVsPack, setShowOrderVsPack] = useState(currentStore.ov ?? true);
  const [showSaved, setShowSaved] = useState<boolean>(false);
  const [addedDialog, setAddedDialog] = useState<{
    label: string;
    cartons: number;
    pcsPerCarton: number;
    addedQty: number;
    newTotalPacked: number;
    orderQty: number;
  } | null>(null);
  const [showCbm, setShowCbm] = useState(false); // Optional CBM

  const availableColours = Object.keys(activePO?.cells || {});
  const availableSizes = sizes(activePO?.range);

  // Ratio Pack State
  const [ratioColour, setRatioColour] = useState<string>(availableColours[0] || 'Navy');
  const [ratioSets, setRatioSets] = useState<number>(2);
  const [ratioValues, setRatioValues] = useState<Record<string, number>>(() => {
    const init: Record<string, number> = {};
    sizes(activePO?.range).forEach(s => {
      init[s] = 0;
    });
    return init;
  });

  useEffect(() => {
    if (!activePO) return;
    const store = packingMap[activePO.no];
    setCartonGroups(store?.g || []);
    setShowOrderVsPack(store?.ov ?? true);
    const cols = Object.keys(activePO.cells || {});
    setRatioColour(cols[0] || '');
    const szs = sizes(activePO.range);
    const init: Record<string, number> = {};
    szs.forEach(s => {
      init[s] = 0;
    });
    setRatioValues(init);
  }, [activePO?.no]);

  // New Carton Form
  const [newGroup, setNewGroup] = useState<CartonGroup>({
    ct: 10,
    u: 'cm',
    l: 0,
    w: 0,
    h: 0,
    nw: 10,
    gw: 11,
    lines: [{ c: availableColours[0] || 'Navy', s: availableSizes[0] || 'M', q: 12 }]
  });

  // Auto-fill solid packs from PO
  const handleAutoFill = () => {
    if (!activePO) return;
    const groups: CartonGroup[] = [];
    Object.keys(activePO.cells || {}).forEach(c => {
      sizes(activePO.range).forEach(s => {
        const q = activePO.cells[c]?.[s] || 0;
        if (q > 0) {
          const ct = Math.ceil(q / 12);
          groups.push({
            ct,
            u: 'cm',
            l: showCbm ? 60 : 0,
            w: showCbm ? 40 : 0,
            h: showCbm ? 40 : 0,
            nw: Math.round(q * 0.35 * 10) / 10,
            gw: Math.round((q * 0.35 + ct * 0.9) * 10) / 10,
            lines: [{ c, s, q: 12 }]
          });
        }
      });
    });
    setCartonGroups(groups);
  };

  const handleAddCartonGroup = () => {
    if (newGroup.ct <= 0 || newGroup.lines.some(l => !l.s || l.q <= 0)) {
      alert('Please enter valid carton count, size and quantity per carton');
      return;
    }
    const pcsPerCtn = newGroup.lines.reduce((s, l) => s + (Number(l.q) || 0), 0);
    const addedQty = newGroup.ct * pcsPerCtn;
    const prevTotal = cartonGroups.reduce(
      (sum, g) => sum + g.ct * g.lines.reduce((ls, l) => ls + (Number(l.q) || 0), 0),
      0
    );
    setCartonGroups(prev => [...prev, JSON.parse(JSON.stringify(newGroup))]);
    setAddedDialog({
      label: 'Carton Group Added',
      cartons: newGroup.ct,
      pcsPerCarton: pcsPerCtn,
      addedQty,
      newTotalPacked: prevTotal + addedQty,
      orderQty: activePO ? qty(activePO) : 0
    });
  };

  // Add Ratio Pack Group
  const ratioPerSet = availableSizes.reduce((sum, s) => sum + (Number(ratioValues[s]) || 0), 0);
  const ratioPcsPerCarton = ratioPerSet * (Number(ratioSets) || 0);

  const handleAddRatioGroup = () => {
    if (newGroup.ct <= 0) {
      alert('Please enter valid number of cartons above');
      return;
    }
    if (!ratioColour) {
      alert('Please select a colour for the ratio pack');
      return;
    }
    if (ratioSets <= 0 || ratioPerSet <= 0) {
      alert('Please enter sets per carton and at least one size ratio quantity');
      return;
    }

    const lines = availableSizes
      .map(s => ({
        c: ratioColour,
        s,
        q: (Number(ratioValues[s]) || 0) * ratioSets
      }))
      .filter(l => l.q > 0);

    const group: CartonGroup = {
      ct: newGroup.ct,
      u: newGroup.u || 'cm',
      l: showCbm ? newGroup.l : 0,
      w: showCbm ? newGroup.w : 0,
      h: showCbm ? newGroup.h : 0,
      nw: newGroup.nw,
      gw: newGroup.gw,
      lines,
      ratio: {
        c: ratioColour,
        sets: ratioSets,
        rr: { ...ratioValues }
      }
    };

    const pcsPerCtn = lines.reduce((s, l) => s + (Number(l.q) || 0), 0);
    const addedQty = group.ct * pcsPerCtn;
    const prevTotal = cartonGroups.reduce(
      (sum, g) => sum + g.ct * g.lines.reduce((ls, l) => ls + (Number(l.q) || 0), 0),
      0
    );
    setCartonGroups(prev => [...prev, group]);
    setAddedDialog({
      label: `Ratio Pack Added (${ratioColour})`,
      cartons: group.ct,
      pcsPerCarton: pcsPerCtn,
      addedQty,
      newTotalPacked: prevTotal + addedQty,
      orderQty: activePO ? qty(activePO) : 0
    });
  };

  const handleSaveAll = () => {
    if (!activePO) return;
    const store: PackingListStore = {
      ...currentStore,
      ov: showOrderVsPack,
      saved: true,
      g: cartonGroups
    };
    onSavePacking(activePO.no, store);
    alert('Packing list saved successfully!');
  };

  // Calculations
  let cartonRunning = 1;
  let totalCartons = 0;
  let totalPieces = 0;
  let totalNet = 0;
  let totalGross = 0;
  let totalCbm = 0;

  const packSummary: Record<string, number> = {};
  const sizeTotalPcs: Record<string, number> = {};
  availableSizes.forEach(s => {
    sizeTotalPcs[s] = 0;
  });

  const rows = cartonGroups.map((g, idx) => {
    const pcsPerCarton = g.lines.reduce((sum, l) => sum + (Number(l.q) || 0), 0);
    const grpPieces = g.ct * pcsPerCarton;
    const f = g.u === 'in' ? 2.54 : 1;
    const hasDim = (Number(g.l) || 0) > 0 && (Number(g.w) || 0) > 0 && (Number(g.h) || 0) > 0;
    const cbm = hasDim ? (g.ct * (g.l * f) * (g.w * f) * (g.h * f)) / 1e6 : 0;

    const startNum = cartonRunning;
    const endNum = cartonRunning + g.ct - 1;
    cartonRunning += g.ct;

    totalCartons += g.ct;
    totalPieces += grpPieces;
    totalNet += g.nw * g.ct;
    totalGross += g.gw * g.ct;
    totalCbm += cbm;

    const perCtnBySize: Record<string, number> = {};
    g.lines.forEach(l => {
      const qVal = Number(l.q) || 0;
      const key = `${l.c}|${l.s}`;
      packSummary[key] = (packSummary[key] || 0) + g.ct * qVal;
      perCtnBySize[l.s] = (perCtnBySize[l.s] || 0) + qVal;
      sizeTotalPcs[l.s] = (sizeTotalPcs[l.s] || 0) + g.ct * qVal;
    });

    const uniqueColours = Array.from(new Set(g.lines.map(l => l.c).filter(Boolean))).join(', ');
    const ratioSubtitle = g.ratio
      ? `Ratio ${availableSizes.map(s => g.ratio?.rr?.[s] ?? 0).join(' : ')} × ${g.ratio.sets} set(s)`
      : '';

    return {
      range: startNum === endNum ? `${startNum}` : `${startNum} - ${endNum}`,
      colourText: uniqueColours || '-',
      ratioSubtitle,
      perCtnBySize,
      pcsPerCarton,
      cartons: g.ct,
      totalPcs: grpPieces,
      netKg: fmt(g.nw * g.ct),
      grossKg: fmt(g.gw * g.ct),
      dim: hasDim ? `${g.l}×${g.w}×${g.h} ${g.u}` : '-',
      cbm: hasDim ? fmt(cbm) : '-',
      idx
    };
  });

  const savedEntries = Object.entries(packingMap || {})
    .filter(([, store]) => store && (store.saved || (store.g && store.g.length > 0)))
    .map(([poNo, store]) => {
      const po = pos.find(p => p.no === poNo);
      const buyer = buyers.find(b => b.id === po?.b);
      const groups = store.g || [];
      const ctns = groups.reduce((a, g) => a + (Number(g.ct) || 0), 0);
      const pcs = groups.reduce(
        (a, g) => a + (Number(g.ct) || 0) * g.lines.reduce((ls, l) => ls + (Number(l.q) || 0), 0),
        0
      );
      const nw = groups.reduce((a, g) => a + (Number(g.nw) || 0) * (Number(g.ct) || 0), 0);
      const gw = groups.reduce((a, g) => a + (Number(g.gw) || 0) * (Number(g.ct) || 0), 0);
      return { poNo, po, buyer, ctns, pcs, nw, gw };
    });

  if (!activePO) {
    return <div>No Purchase Orders found.</div>;
  }

  return (
    <div>
      <div className="np" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px', flexWrap: 'wrap', gap: '8px' }}>
        <h2>Packing List</h2>
        <div style={{ display: 'flex', gap: '8px' }}>
          <button className="l" onClick={() => setShowSaved(prev => !prev)}>
            {showSaved ? '✕ Close Saved Lists' : `📋 Saved Packing Lists (${savedEntries.length})`}
          </button>
          <button className="s" onClick={handleSaveAll}>
            💾 Save Packing List
          </button>
          <button onClick={() => window.print()}>
            🖨️ Print / Save Document
          </button>
        </div>
      </div>

      {addedDialog && (
        <div
          className="np"
          onClick={() => setAddedDialog(null)}
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(11, 36, 85, 0.45)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 9999,
            padding: '16px'
          }}
        >
          <div
            onClick={e => e.stopPropagation()}
            style={{
              background: '#fff',
              borderRadius: '10px',
              padding: '20px 24px',
              width: '100%',
              maxWidth: '400px',
              boxShadow: '0 20px 45px rgba(0,0,0,0.22)',
              borderTop: '4px solid #1f7a4d'
            }}
          >
            <h3 style={{ margin: '0 0 12px', color: '#0b2455', fontSize: '17px' }}>
              ✅ {addedDialog.label}
            </h3>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr auto', gap: '8px 12px', fontSize: '13px', marginBottom: '14px' }}>
              <span style={{ color: '#475569' }}>Cartons Added:</span>
              <b>{fmt(addedDialog.cartons)}</b>
              <span style={{ color: '#475569' }}>Pieces per Carton:</span>
              <b>{fmt(addedDialog.pcsPerCarton)} pcs</b>
              <span style={{ color: '#475569' }}>Quantity Added Now:</span>
              <b style={{ color: '#1f7a4d', fontSize: '15px' }}>{fmt(addedDialog.addedQty)} pcs</b>
              <span style={{ color: '#475569', borderTop: '1px solid #e2e8f0', paddingTop: '6px' }}>Total Packed / Order Qty:</span>
              <b style={{ borderTop: '1px solid #e2e8f0', paddingTop: '6px' }}>
                {fmt(addedDialog.newTotalPacked)} / {fmt(addedDialog.orderQty)} pcs
              </b>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '12px', marginBottom: '14px' }}>
              <span style={{ color: addedDialog.orderQty - addedDialog.newTotalPacked >= 0 ? '#0b2455' : '#c0392b', fontWeight: 600 }}>
                {addedDialog.orderQty - addedDialog.newTotalPacked > 0
                  ? `Remaining to pack: ${fmt(addedDialog.orderQty - addedDialog.newTotalPacked)} pcs`
                  : addedDialog.orderQty - addedDialog.newTotalPacked === 0
                  ? 'Order quantity fully packed!'
                  : `Over-packed by ${fmt(addedDialog.newTotalPacked - addedDialog.orderQty)} pcs`}
              </span>
            </div>
            <div style={{ textAlign: 'right' }}>
              <button type="button" className="s" onClick={() => setAddedDialog(null)} style={{ padding: '7px 22px' }}>
                OK
              </button>
            </div>
          </div>
        </div>
      )}

      {showSaved && (
        <div className="np card" style={{ marginBottom: '16px', padding: '14px' }}>
          <h3 style={{ margin: '0 0 10px' }}>Saved Packing Lists ({savedEntries.length})</h3>
          {savedEntries.length === 0 ? (
            <p style={{ margin: 0, opacity: 0.75 }}>Abhi koi Packing List save nahi hui hai.</p>
          ) : (
            <div className="tw">
              <table>
                <thead>
                  <tr>
                    <th>PO No.</th>
                    <th>Style</th>
                    <th>Buyer</th>
                    <th style={{ textAlign: 'right' }}>Cartons</th>
                    <th style={{ textAlign: 'right' }}>Total Pcs</th>
                    <th style={{ textAlign: 'right' }}>Net Wt (kg)</th>
                    <th style={{ textAlign: 'right' }}>Gross Wt (kg)</th>
                    <th style={{ textAlign: 'center' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {savedEntries.map(({ poNo, po, buyer, ctns, pcs, nw, gw }) => (
                    <tr key={poNo} style={poNo === activePO.no ? { background: 'rgba(197,154,46,0.12)' } : undefined}>
                      <td><b>{poNo}</b></td>
                      <td>{po?.style || '—'}</td>
                      <td>{buyer?.name || '—'}</td>
                      <td style={{ textAlign: 'right' }}>{fmt(ctns)}</td>
                      <td style={{ textAlign: 'right' }}><b>{fmt(pcs)} pcs</b></td>
                      <td style={{ textAlign: 'right' }}>{fmt(nw)}</td>
                      <td style={{ textAlign: 'right' }}>{fmt(gw)}</td>
                      <td style={{ textAlign: 'center', whiteSpace: 'nowrap' }}>
                        <button
                          type="button"
                          className="s"
                          style={{ marginRight: '6px', padding: '4px 10px', fontSize: '12px' }}
                          onClick={() => {
                            onSelectPO(poNo);
                            setShowSaved(false);
                          }}
                        >
                          👁️ View / Edit
                        </button>
                        <button
                          type="button"
                          className="l"
                          style={{ padding: '4px 10px', fontSize: '12px', color: 'var(--er)' }}
                          onClick={() => {
                            if (confirm(`Remove saved packing list for ${poNo}?`)) {
                              onSavePacking(poNo, { ov: true, saved: false, g: [] });
                              if (poNo === activePO.no) {
                                setCartonGroups([]);
                              }
                            }
                          }}
                        >
                          🗑️ Remove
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

      <div className="np" style={{ display: 'flex', gap: '16px', alignItems: 'center', marginBottom: '14px', flexWrap: 'wrap' }}>
        <label style={{ maxWidth: '300px', margin: 0 }}>
          Select Purchase Order:
          <select value={selectedPO} onChange={e => onSelectPO(e.target.value)}>
            {pos.map(p => (
              <option key={p.no} value={p.no}>
                {p.no} - {p.style}
              </option>
            ))}
          </select>
        </label>

        <label style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', margin: 0, cursor: 'pointer', fontSize: '13px' }}>
          <input
            type="checkbox"
            checked={showCbm}
            onChange={e => setShowCbm(e.target.checked)}
            style={{ width: 'auto' }}
          />
          Include CBM &amp; Dimensions (Optional)
        </label>

        <label style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', margin: 0, cursor: 'pointer', fontSize: '13px' }}>
          <input
            type="checkbox"
            checked={showOrderVsPack}
            onChange={e => setShowOrderVsPack(e.target.checked)}
            style={{ width: 'auto' }}
          />
          Order vs Pack Reconciliation
        </label>
      </div>

      {/* Carton Entry Builder */}
      <div className="doc np" style={{ marginBottom: '14px' }}>
        <h4>Add Carton Group</h4>
        <div className="g">
          <label>
            Number of Cartons
            <input
              type="number"
              min="1"
              value={newGroup.ct}
              onChange={e => setNewGroup({ ...newGroup, ct: parseInt(e.target.value, 10) || 1 })}
            />
          </label>
          <label>
            Net Weight / Ctn (kg)
            <input
              type="number"
              step="0.1"
              value={newGroup.nw}
              onChange={e => setNewGroup({ ...newGroup, nw: parseFloat(e.target.value) || 0 })}
            />
          </label>
          <label>
            Gross Weight / Ctn (kg)
            <input
              type="number"
              step="0.1"
              value={newGroup.gw}
              onChange={e => setNewGroup({ ...newGroup, gw: parseFloat(e.target.value) || 0 })}
            />
          </label>
          {showCbm && (
            <>
              <label>
                Unit
                <select
                  value={newGroup.u || 'cm'}
                  onChange={e => setNewGroup({ ...newGroup, u: e.target.value as any })}
                >
                  <option value="cm">cm</option>
                  <option value="in">inches</option>
                </select>
              </label>
              <label>
                Length ({newGroup.u})
                <input
                  type="number"
                  value={newGroup.l || ''}
                  placeholder="Optional"
                  onChange={e => setNewGroup({ ...newGroup, l: parseFloat(e.target.value) || 0 })}
                />
              </label>
              <label>
                Width ({newGroup.u})
                <input
                  type="number"
                  value={newGroup.w || ''}
                  placeholder="Optional"
                  onChange={e => setNewGroup({ ...newGroup, w: parseFloat(e.target.value) || 0 })}
                />
              </label>
              <label>
                Height ({newGroup.u})
                <input
                  type="number"
                  value={newGroup.h || ''}
                  placeholder="Optional"
                  onChange={e => setNewGroup({ ...newGroup, h: parseFloat(e.target.value) || 0 })}
                />
              </label>
            </>
          )}
        </div>

        <div style={{ marginTop: '8px' }}>
          <strong>Carton Contents (Solid / Mix Pack)</strong>
          {newGroup.lines.map((l, lIdx) => (
            <div key={lIdx} style={{ display: 'flex', gap: '8px', alignItems: 'center', marginTop: '6px' }}>
              <select
                style={{ width: '160px' }}
                value={l.c}
                onChange={e => {
                  const updated = [...newGroup.lines];
                  updated[lIdx].c = e.target.value;
                  setNewGroup({ ...newGroup, lines: updated });
                }}
              >
                {availableColours.map(c => <option key={c} value={c}>{c}</option>)}
              </select>

              <select
                style={{ width: '120px' }}
                value={l.s}
                onChange={e => {
                  const updated = [...newGroup.lines];
                  updated[lIdx].s = e.target.value;
                  setNewGroup({ ...newGroup, lines: updated });
                }}
              >
                {availableSizes.map(s => <option key={s} value={s}>{s}</option>)}
              </select>

              <input
                type="number"
                placeholder="Pcs / ctn"
                style={{ width: '120px' }}
                value={l.q || ''}
                onChange={e => {
                  const updated = [...newGroup.lines];
                  updated[lIdx].q = e.target.value === '' ? 0 : parseInt(e.target.value, 10) || 0;
                  setNewGroup({ ...newGroup, lines: updated });
                }}
              />

              {newGroup.lines.length > 1 && (
                <button
                  type="button"
                  className="l"
                  onClick={() => {
                    setNewGroup({ ...newGroup, lines: newGroup.lines.filter((_, i) => i !== lIdx) });
                  }}
                >
                  ✕
                </button>
              )}
            </div>
          ))}

          <div style={{ marginTop: '8px', display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            <button
              type="button"
              className="l"
              onClick={() => {
                setNewGroup({
                  ...newGroup,
                  lines: [...newGroup.lines, { c: availableColours[0] || '', s: availableSizes[0] || '', q: 12 }]
                });
              }}
            >
              + Mix Size / Colour in Carton
            </button>
            <button type="button" className="s" onClick={handleAddCartonGroup}>
              + Add to Packing List
            </button>
            <button type="button" className="l" onClick={handleAutoFill}>
              ⚡ Auto-Generate Solid Pack from PO
            </button>
          </div>
        </div>
      </div>

      {/* Ratio Pack Builder Card */}
      <div className="doc np" style={{ marginBottom: '14px' }}>
        <h4 style={{ margin: '0 0 8px 0' }}>
          Ratio pack — uses the number of cartons, carton size and weights entered above
        </h4>
        <div className="g" style={{ maxWidth: '520px' }}>
          <label>
            Colour
            <select value={ratioColour} onChange={e => setRatioColour(e.target.value)}>
              {availableColours.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
          </label>
          <label>
            Sets per carton
            <input
              type="number"
              min="1"
              value={ratioSets || ''}
              placeholder="1"
              onChange={e => setRatioSets(e.target.value === '' ? 0 : parseInt(e.target.value, 10) || 0)}
            />
          </label>
        </div>

        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', marginTop: '10px' }}>
          {availableSizes.map(s => (
            <label key={s} style={{ width: '90px', margin: 0 }}>
              {s}
              <input
                type="number"
                min="0"
                placeholder="0"
                value={ratioValues[s] ? ratioValues[s] : ''}
                onChange={e => {
                  const v = e.target.value === '' ? 0 : parseInt(e.target.value, 10) || 0;
                  setRatioValues(prev => ({ ...prev, [s]: v }));
                }}
              />
            </label>
          ))}
        </div>

        <div style={{ marginTop: '10px', fontSize: '12.5px', color: 'var(--mu)' }}>
          Ratio <b>{availableSizes.map(s => ratioValues[s] || 0).join(' : ')}</b> &times; <b>{ratioSets || 0} set(s)</b> ={' '}
          <b style={{ color: 'var(--ac)' }}>{ratioPcsPerCarton} pcs per carton</b>{' '}
          &rarr; per carton:{' '}
          {availableSizes.map((s, i) => (
            <span key={s}>
              {i > 0 ? ' · ' : ''}
              <b>{s}</b> = {(Number(ratioValues[s]) || 0) * (Number(ratioSets) || 0)} pcs
            </span>
          ))}
        </div>

        <div style={{ marginTop: '10px' }}>
          <button type="button" className="s" onClick={handleAddRatioGroup}>
            + Add ratio group to packing list
          </button>
        </div>
      </div>

      {/* Formal Packing List Document */}
      <div className="doc pdoc">
        <div className="lh">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo.png" alt="Sourix Logo" />
          <b>Sourix Sourcing Private Limited</b>
        </div>

        <div className="cqa">
          <div className="qt" style={{ justifyContent: 'center' }}>
            <div className="qt1">PACKING LIST</div>
          </div>

          <table className="pgt">
            <tbody>
              <tr>
                <th>Packing List No.</th>
                <th>PO Number</th>
                <th>Style No.</th>
                <th>Customer (Buyer)</th>
                <th>Factory (Supplier)</th>
              </tr>
              <tr>
                <td><b>{currentStore.no || 'PL-001'}</b></td>
                <td><b>{activePO.no}</b></td>
                <td>{activePO.style} {activePO.desc ? `(${activePO.desc})` : ''}</td>
                <td><b>{activeBuyer?.name || '-'}</b></td>
                <td><b>{activeFactory?.name || '-'}</b></td>
              </tr>
            </tbody>
          </table>

          <h4 style={{ marginTop: '14px' }}>Carton Breakdown</h4>
          <table className="qdt">
            <thead>
              <tr>
                <th rowSpan={2}>Carton No.</th>
                <th rowSpan={2}>Colour</th>
                <th colSpan={availableSizes.length} style={{ textAlign: 'center' }}>
                  Pieces per carton, by size
                </th>
                <th rowSpan={2}>Pcs / Ctn</th>
                <th rowSpan={2}>Cartons</th>
                <th rowSpan={2}>Total Pcs</th>
                <th rowSpan={2}>Net kg</th>
                <th rowSpan={2}>Gross kg</th>
                {showCbm && <th rowSpan={2}>Carton size</th>}
                {showCbm && <th rowSpan={2}>CBM</th>}
                <th rowSpan={2} className="np actions-col">Action</th>
              </tr>
              <tr>
                {availableSizes.map(s => (
                  <th key={s} style={{ textAlign: 'center' }}>{s}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map(r => (
                <tr key={r.idx}>
                  <td><b>{r.range}</b></td>
                  <td>
                    <b>{r.colourText}</b>
                    {r.ratioSubtitle && (
                      <div style={{ fontSize: '10px', color: '#64748b' }}>{r.ratioSubtitle}</div>
                    )}
                  </td>
                  {availableSizes.map(s => (
                    <td key={s} style={{ textAlign: 'center' }}>
                      {r.perCtnBySize[s] ? r.perCtnBySize[s] : '-'}
                    </td>
                  ))}
                  <td>{r.pcsPerCarton}</td>
                  <td>{r.cartons}</td>
                  <td><b>{fmt(r.totalPcs)}</b></td>
                  <td>{r.netKg}</td>
                  <td>{r.grossKg}</td>
                  {showCbm && <td>{r.dim}</td>}
                  {showCbm && <td>{r.cbm}</td>}
                  <td className="np actions-col">
                    <a
                      className="lk"
                      style={{ color: 'var(--er)' }}
                      onClick={() => setCartonGroups(cartonGroups.filter((_, i) => i !== r.idx))}
                    >
                      Remove
                    </a>
                  </td>
                </tr>
              ))}
              {rows.length > 0 && (
                <tr className="t">
                  <td colSpan={2} style={{ textAlign: 'right' }}><b>Total pieces by size</b></td>
                  {availableSizes.map(s => (
                    <td key={s} style={{ textAlign: 'center' }}><b>{fmt(sizeTotalPcs[s] || 0)}</b></td>
                  ))}
                  <td></td>
                  <td><b>{fmt(totalCartons)}</b></td>
                  <td><b>{fmt(totalPieces)}</b></td>
                  <td><b>{fmt(totalNet)}</b></td>
                  <td><b>{fmt(totalGross)}</b></td>
                  {showCbm && <td></td>}
                  {showCbm && <td><b>{fmt(totalCbm)}</b></td>}
                  <td className="np actions-col"></td>
                </tr>
              )}
            </tbody>
          </table>

          <div className="wb">
            <div>
              <b>{fmt(totalCartons)}</b>
              <span>TOTAL CARTONS</span>
            </div>
            <div>
              <b>{fmt(qty(activePO))}</b>
              <span>ORDER QUANTITY</span>
            </div>
            <div>
              <b>{fmt(totalPieces)}</b>
              <span>PACK QUANTITY</span>
            </div>
            <div>
              <b>{fmt(totalNet)} kg</b>
              <span>TOTAL NET WT</span>
            </div>
            <div>
              <b>{fmt(totalGross)} kg</b>
              <span>TOTAL GROSS WT</span>
            </div>
            {showCbm && (
              <div>
                <b>{fmt(totalCbm)} m³</b>
                <span>TOTAL CBM</span>
              </div>
            )}
          </div>

          {/* Order vs Pack Reconciliation */}
          {showOrderVsPack && (
            <div style={{ marginTop: '16px' }}>
              <h4>Order vs Pack Quantity Reconciliation</h4>
              <table className="qdt">
                <thead>
                  <tr>
                    <th>Colour</th>
                    <th>Size</th>
                    <th>Order Qty</th>
                    <th>Packed Qty</th>
                    <th>Difference</th>
                  </tr>
                </thead>
                <tbody>
                  {availableColours.flatMap(c =>
                    availableSizes.map(s => {
                      const oQ = activePO.cells[c]?.[s] || 0;
                      const pQ = packSummary[`${c}|${s}`] || 0;
                      const diff = pQ - oQ;
                      if (!oQ && !pQ) return null;
                      return (
                        <tr key={`${c}-${s}`}>
                          <td>{c}</td>
                          <td>{s}</td>
                          <td>{fmt(oQ)}</td>
                          <td>{fmt(pQ)}</td>
                          <td>
                            {diff === 0 ? (
                              <span style={{ color: 'var(--ok)', fontWeight: 700 }}>✔ Matches (0)</span>
                            ) : diff > 0 ? (
                              <span style={{ color: 'var(--wn)', fontWeight: 700 }}>+{diff} (Over)</span>
                            ) : (
                              <span style={{ color: 'var(--er)', fontWeight: 700 }}>{diff} (Short)</span>
                            )}
                          </td>
                        </tr>
                      );
                    })
                  )}
                  <tr className="t">
                    <td colSpan={2}><b>Total Pieces</b></td>
                    <td><b>{fmt(qty(activePO))}</b></td>
                    <td><b>{fmt(totalPieces)}</b></td>
                    <td>
                      {totalPieces === qty(activePO) ? (
                        <span style={{ color: 'var(--ok)' }}>✔ Exact Match</span>
                      ) : (
                        <span style={{ color: 'var(--er)' }}>
                          {totalPieces - qty(activePO) > 0 ? `+${totalPieces - qty(activePO)} Over` : `${totalPieces - qty(activePO)} Short`}
                        </span>
                      )}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          )}

          <div className="qsig" style={{ marginTop: '36px' }}>
            <div>
              ___________________________________________<br />
              <strong>Factory Packing In-Charge</strong><br />
              <span style={{ fontSize: '10px', color: '#666' }}>Checked &amp; Verified</span>
            </div>
            <div>
              ___________________________________________<br />
              <strong>Sourix Quality Assurance</strong><br />
              <span style={{ fontSize: '10px', color: '#666' }}>Final Carton Check Signature</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}