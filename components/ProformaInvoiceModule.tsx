'use client';

import React, { useState, useEffect } from 'react';
import PrintLetterhead from './PrintLetterhead';
import { Buyer, PurchaseOrder, ProformaInvoice } from '@/lib/types';
import { qty, val, cq, fmtDate } from '@/lib/utils';

interface ProformaInvoiceModuleProps {
  pos: PurchaseOrder[];
  buyers: Buyer[];
  selectedPO: string;
  onSelectPO: (poNo: string) => void;
  piMap: Record<string, ProformaInvoice>;
  onSavePI: (poNo: string, pi: ProformaInvoice) => void;
  onDeletePI: (poNo: string) => void;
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

const stripConsigneeLine = (text?: string): string => {
  if (!text) return '';
  return text
    .split(/\r?\n/)
    .filter(line => !/^\s*consignee\s*:/i.test(line))
    .join('\n')
    .trim();
};

const defaultSellerText =
  'Sourix Sourcing Private Limited\nAddress: [Enter Full Office Address]\nLahore, Pakistan';

function buildBuyerText(b?: Buyer): string {
  if (!b) return '';
  const loc = [b.addr, b.city, b.country].filter(Boolean).join(', ');
  return [b.name, loc].filter(Boolean).join('\n');
}

function DMYDateInput({
  value,
  onChange
}: {
  value?: string;
  onChange: (val: string) => void;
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
        // Fallback to focus/click below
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
          padding: '6px 10px',
          background: '#f8fafc',
          cursor: 'pointer',
          minHeight: '34px',
          fontSize: '13px',
          color: value ? '#111827' : '#6b7280'
        }}
      >
        <span>{value ? fmtDate(value) : 'dd/mm/yyyy'}</span>
        <span style={{ fontSize: '13px', opacity: 0.75, pointerEvents: 'none' }}>📅</span>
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
      <span className="pi-print-only" style={{ fontSize: '12px' }}>
        {value ? fmtDate(value) : '-'}
      </span>
    </>
  );
}

export default function ProformaInvoiceModule({
  pos,
  buyers,
  selectedPO,
  onSelectPO,
  piMap,
  onSavePI,
  onDeletePI
}: ProformaInvoiceModuleProps) {
  const activePO = pos.find(p => p.no === selectedPO) || pos[0];
  const activeBuyer = buyers.find(b => b.id === activePO?.b) || buyers[0];
  const poIndex = pos.findIndex(p => p.no === activePO?.no) + 1;

  const [viewMode, setViewMode] = useState<'editor' | 'list'>('editor');
  const savedPI: Partial<ProformaInvoice> = (activePO ? piMap[activePO.no] : null) || {};

  const [form, setForm] = useState<ProformaInvoice>({
    no: savedPI.no || `PI-2026-${String(poIndex || 1).padStart(3, '0')}`,
    dt: savedPI.dt || new Date().toISOString().slice(0, 10),
    vd: savedPI.vd || '',
    sel: savedPI.sel || defaultSellerText,
    buy: stripConsigneeLine(savedPI.buy) || buildBuyerText(activeBuyer),
    pay: savedPI.pay || activeBuyer?.pterm || 'TT 60 DAYS',
    del: savedPI.del || `${activeBuyer?.inco || 'FOB'} ${activeBuyer?.dport || ''} / ${activeBuyer?.ship || 'Sea'}`,
    rem: savedPI.rem || 'Goods will be delivered as per confirmed specifications. Validity: 30 days.',
    bn: savedPI.bn || activeBuyer?.bank || 'Meezan Bank Ltd',
    bs: savedPI.bs || activeBuyer?.swift || 'MEZNPKKA',
    ba: savedPI.ba || activeBuyer?.acct || '0300-8899-7700',
    bb: savedPI.bb || 'Sourix Sourcing Private Limited',
    bx: savedPI.bx || []
  });

  useEffect(() => {
    if (!activePO) return;
    const sPI: Partial<ProformaInvoice> = piMap[activePO.no] || {};
    const b = buyers.find(x => x.id === activePO.b) || buyers[0];
    const idx = pos.findIndex(p => p.no === activePO.no) + 1;
    setForm({
      no: sPI.no || `PI-2026-${String(idx || 1).padStart(3, '0')}`,
      dt: sPI.dt || new Date().toISOString().slice(0, 10),
      vd: sPI.vd || '',
      sel: sPI.sel || defaultSellerText,
      buy: stripConsigneeLine(sPI.buy) || buildBuyerText(b),
      pay: sPI.pay || b?.pterm || 'TT 60 DAYS',
      del: sPI.del || `${b?.inco || 'FOB'} ${b?.dport || ''} / ${b?.ship || 'Sea'}`,
      rem: sPI.rem || 'Goods will be delivered as per confirmed specifications. Validity: 30 days.',
      bn: sPI.bn || b?.bank || 'Meezan Bank Ltd',
      bs: sPI.bs || b?.swift || 'MEZNPKKA',
      ba: sPI.ba || b?.acct || '0300-8899-7700',
      bb: sPI.bb || 'Sourix Sourcing Private Limited',
      bx: sPI.bx || []
    });
  }, [activePO?.no]);

  const handleSave = () => {
    if (!activePO) return;
    const cleanForm: ProformaInvoice = {
      ...form,
      buy: stripConsigneeLine(form.buy)
    };
    setForm(cleanForm);
    onSavePI(activePO.no, cleanForm);
    alert('Proforma Invoice saved successfully!');
  };

  const handleAddBankLine = () => {
    setForm(prev => ({
      ...prev,
      bx: [...(prev.bx || []), { k: '', v: '' }]
    }));
  };

  const handleRemoveBankLine = (idx: number) => {
    setForm(prev => ({
      ...prev,
      bx: (prev.bx || []).filter((_, i) => i !== idx)
    }));
  };

  if (!activePO) {
    return <div>No Purchase Orders found.</div>;
  }

  const cs = Object.keys(activePO.cells || {});
  const totalQuantity = qty(activePO);
  const totalValue = val(activePO);
  const sellerPrintText = (form.sel || defaultSellerText).trim();
  const buyerPrintText = stripConsigneeLine(form.buy) || buildBuyerText(activeBuyer);

  return (
    <div>
      <style>{`
        .pi-print-only { display: none; }
        @media print {
          .pi-print-only { display: block !important; }
        }
      `}</style>
      <div
        className="np"
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: '12px',
          flexWrap: 'wrap',
          gap: '8px'
        }}
      >
        <h2>Proforma Invoice (PI)</h2>
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          <button className="l" onClick={() => setViewMode(viewMode === 'editor' ? 'list' : 'editor')}>
            {viewMode === 'editor' ? `📋 Saved Proforma Invoices (${Object.keys(piMap).length})` : '📝 PI Document'}
          </button>
          {viewMode === 'editor' && (
            <button className="s" onClick={handleSave}>
              💾 Save Proforma Invoice
            </button>
          )}
          <button onClick={() => window.print()}>
            🖨️ Print / Save Document
          </button>
        </div>
      </div>

      {viewMode === 'list' ? (
        <div>
          <PrintLetterhead title="Saved Proforma Invoices Directory" />
          <div className="tw">
            <table>
              <thead>
                <tr>
                  <th>PI No.</th>
                  <th>PO #</th>
                  <th>PI Date</th>
                  <th>Customer (Buyer)</th>
                  <th>Payment Term</th>
                  <th style={{ textAlign: 'right' }}>Total Qty</th>
                  <th style={{ textAlign: 'right' }}>Total Value</th>
                  <th className="np actions-col">Actions</th>
                </tr>
              </thead>
              <tbody>
                {Object.keys(piMap).length > 0 ? (
                  Object.entries(piMap).map(([poNo, pi]) => {
                    const po = pos.find(p => p.no === poNo);
                    const buyer = buyers.find(b => b.id === po?.b);
                    return (
                      <tr key={poNo}>
                        <td><b>{pi.no}</b></td>
                        <td>{poNo}</td>
                        <td>{fmtDate(pi.dt)}</td>
                        <td>{buyer?.name || '-'}</td>
                        <td>{pi.pay || '-'}</td>
                        <td style={{ textAlign: 'right' }}>{po ? `${fmtQty(qty(po))} pcs` : '-'}</td>
                        <td style={{ textAlign: 'right' }}><b>{po ? `${po.cur} ${fmtMoney(val(po))}` : '-'}</b></td>
                        <td className="np actions-col">
                          <a
                            className="lk"
                            onClick={() => {
                              onSelectPO(poNo);
                              setViewMode('editor');
                            }}
                          >
                            View / Edit
                          </a>
                          {' · '}
                          <a
                            className="lk"
                            style={{ color: 'var(--er)' }}
                            onClick={() => {
                              if (confirm(`Delete Proforma Invoice ${pi.no}?`)) {
                                onDeletePI(poNo);
                              }
                            }}
                          >
                            Delete
                          </a>
                        </td>
                      </tr>
                    );
                  })
                ) : (
                  <tr>
                    <td colSpan={8} style={{ textAlign: 'center', padding: '16px', color: 'var(--mu)' }}>
                      No Proforma Invoices saved yet. Open a PO and click &quot;Save Proforma Invoice&quot;.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <>
          <div className="np" style={{ marginBottom: '14px' }}>
            <label style={{ maxWidth: '300px' }}>
              Select Purchase Order:
              <select value={selectedPO} onChange={e => onSelectPO(e.target.value)}>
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
              <img src="/logo.png" alt="Sourix Logo" loading="eager" />
              <b>Sourix Sourcing Private Limited</b>
            </div>

            <div className="cqa">
              <div className="qt" style={{ justifyContent: 'center' }}>
                <div className="qt1">PROFORMA INVOICE</div>
              </div>

              <table className="qk">
                <tbody>
                  <tr>
                    <th>PI No.</th>
                    <td>
                      <input
                        className="np"
                        value={form.no || ''}
                        onChange={e => setForm({ ...form, no: e.target.value })}
                      />
                      <span className="pi-print-only" style={{ fontWeight: 700 }}>{form.no || '-'}</span>
                    </td>
                    <th>PI Date</th>
                    <td>
                      <DMYDateInput
                        value={form.dt || ''}
                        onChange={v => setForm({ ...form, dt: v })}
                      />
                    </td>
                  </tr>
                  <tr>
                    <th>PO Number</th>
                    <td><b>{activePO.no}</b></td>
                    <th>Valid Until</th>
                    <td>
                      <DMYDateInput
                        value={form.vd || ''}
                        onChange={v => setForm({ ...form, vd: v })}
                      />
                    </td>
                  </tr>
                  <tr>
                    <th>Payment Term</th>
                    <td>
                      <input
                        value={form.pay || ''}
                        onChange={e => setForm({ ...form, pay: e.target.value })}
                      />
                    </td>
                    <th>Delivery Term</th>
                    <td>
                      <input
                        value={form.del || ''}
                        onChange={e => setForm({ ...form, del: e.target.value })}
                      />
                    </td>
                  </tr>
                </tbody>
              </table>

              <div className="qpar">
                <div className="qbox">
                  <h4>Seller (Name &amp; Address)</h4>
                  <textarea
                    className="np"
                    rows={4}
                    placeholder={'Sourix Sourcing Private Limited\nFull Office Address\nCity, Country\nPhone / Email'}
                    value={form.sel || ''}
                    onChange={e => setForm({ ...form, sel: e.target.value })}
                  />
                  <div
                    className="pi-print-only"
                    style={{ whiteSpace: 'pre-line', fontSize: '12px', lineHeight: 1.5 }}
                  >
                    {sellerPrintText}
                  </div>
                </div>
                <div className="qbox">
                  <h4>Buyer</h4>
                  <textarea
                    className="np"
                    rows={4}
                    value={form.buy || ''}
                    onChange={e => setForm({ ...form, buy: e.target.value })}
                  />
                  <div
                    className="pi-print-only"
                    style={{ whiteSpace: 'pre-line', fontSize: '12px', lineHeight: 1.5 }}
                  >
                    {buyerPrintText}
                  </div>
                </div>
              </div>

              <h4 style={{ marginTop: '14px' }}>Goods &amp; Pricing</h4>
              <table className="qdt">
                <thead>
                  <tr>
                    <th>Style No.</th>
                    <th>Colour</th>
                    <th style={{ textAlign: 'right' }}>Quantity (pcs)</th>
                    <th style={{ textAlign: 'right' }}>Unit Price</th>
                    <th style={{ textAlign: 'right' }}>Amount</th>
                  </tr>
                </thead>
                <tbody>
                  {cs.map((x, i) => {
                    const cQty = cq(activePO, x);
                    return (
                      <tr key={x}>
                        {i === 0 ? (
                          <td rowSpan={cs.length} style={{ verticalAlign: 'middle' }}>
                            <b>{activePO.style}</b>
                          </td>
                        ) : null}
                        <td>{x}</td>
                        <td style={{ textAlign: 'right' }}>{fmtQty(cQty)}</td>
                        <td style={{ textAlign: 'right' }}>{activePO.cur} {fmtMoney(activePO.bp)}</td>
                        <td style={{ textAlign: 'right' }}>{activePO.cur} {fmtMoney(cQty * activePO.bp)}</td>
                      </tr>
                    );
                  })}
                  <tr className="t">
                    <td colSpan={2}><b>Total</b></td>
                    <td style={{ textAlign: 'right' }}><b>{fmtQty(totalQuantity)} pcs</b></td>
                    <td></td>
                    <td style={{ textAlign: 'right' }}><b>{activePO.cur} {fmtMoney(totalValue)}</b></td>
                  </tr>
                </tbody>
              </table>

              <h4 style={{ marginTop: '14px' }}>Bank Details (Remit To)</h4>
              <table className="qk">
                <tbody>
                  <tr>
                    <th>Beneficiary</th>
                    <td colSpan={3}>
                      <input
                        value={form.bb || ''}
                        onChange={e => setForm({ ...form, bb: e.target.value })}
                      />
                    </td>
                  </tr>
                  <tr>
                    <th>Bank Name</th>
                    <td colSpan={3}>
                      <input
                        value={form.bn || ''}
                        onChange={e => setForm({ ...form, bn: e.target.value })}
                      />
                    </td>
                  </tr>
                  <tr>
                    <th>SWIFT Code</th>
                    <td colSpan={3}>
                      <input
                        value={form.bs || ''}
                        onChange={e => setForm({ ...form, bs: e.target.value })}
                      />
                    </td>
                  </tr>
                  <tr>
                    <th>Account / IBAN</th>
                    <td colSpan={3}>
                      <input
                        value={form.ba || ''}
                        onChange={e => setForm({ ...form, ba: e.target.value })}
                      />
                    </td>
                  </tr>
                  {(form.bx || []).map((line, idx) => (
                    <tr key={idx}>
                      <th>
                        <input
                          placeholder="Label"
                          value={line.k}
                          onChange={e => {
                            const updated = [...(form.bx || [])];
                            updated[idx].k = e.target.value;
                            setForm({ ...form, bx: updated });
                          }}
                        />
                      </th>
                      <td colSpan={3}>
                        <input
                          placeholder="Value"
                          value={line.v}
                          onChange={e => {
                            const updated = [...(form.bx || [])];
                            updated[idx].v = e.target.value;
                            setForm({ ...form, bx: updated });
                          }}
                        />
                        <a className="lk np" onClick={() => handleRemoveBankLine(idx)} style={{ color: 'var(--er)' }}>
                          Remove
                        </a>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <button type="button" className="l np" onClick={handleAddBankLine} style={{ marginTop: '4px' }}>
                + Add Extra Bank Detail Line
              </button>

              <h4 style={{ marginTop: '14px' }}>Remarks / Special Conditions</h4>
              <textarea
                rows={2}
                value={form.rem || ''}
                onChange={e => setForm({ ...form, rem: e.target.value })}
              />

              <div className="qsig" style={{ marginTop: '36px' }}>
                <div>
                  ___________________________________________<br />
                  <strong>Authorised Signature - Sourix Sourcing</strong><br />
                  <span style={{ fontSize: '10px', color: '#666' }}>Seal &amp; Signature</span>
                </div>
                <div>
                  ___________________________________________<br />
                  <strong>Buyer Acceptance</strong><br />
                  <span style={{ fontSize: '10px', color: '#666' }}>Signature, Stamp &amp; Date</span>
                </div>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}