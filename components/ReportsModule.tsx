'use client';

import React, { useState } from 'react';
import { Buyer, Factory, PurchaseOrder, QAInspection } from '@/lib/types';
import { fmt, qty, val, earn, taStat, MS, tst, milestonePlannedDate } from '@/lib/utils';
import { fmtDate } from '@/lib/utils';
interface ReportsModuleProps {
  pos: PurchaseOrder[];
  buyers: Buyer[];
  factories: Factory[];
  inspections: QAInspection[];
  taMap: Record<string, Record<number, string>>;
}

export default function ReportsModule({
  pos,
  buyers,
  factories,
  inspections,
  taMap
}: ReportsModuleProps) {
  const [activeTab, setActiveTab] = useState<'o' | 'pr' | 'y' | 'ta' | 'qa'>('o');
  const [dateBasis, setDateBasis] = useState<'fdel' | 'csd' | 'sd' | 'all'>('fdel');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [seasonFilter, setSeasonFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [buyerFilter, setBuyerFilter] = useState('');
  const [factoryFilter, setFactoryFilter] = useState('');

  const seasons = [...new Set(pos.map(p => p.season).filter(Boolean))];

  const getEffectiveDate = (p: PurchaseOrder, basis: 'fdel' | 'csd' | 'sd') => {
    if (basis === 'csd') return p.csd || '';
    if (basis === 'sd') return p.shipd || '';
    return p.fdel || '';
  };

  const filteredPOs = pos.filter(p => {
    if (seasonFilter && p.season !== seasonFilter) return false;
    if (statusFilter && p.status !== statusFilter) return false;
    if (buyerFilter && p.b !== buyerFilter) return false;
    if (factoryFilter && p.f !== factoryFilter) return false;

    if (fromDate || toDate) {
      if (dateBasis === 'all') {
        const anyMatches = (['fdel', 'csd', 'sd'] as const).some(b => {
          const d = getEffectiveDate(p, b);
          if (!d) return false;
          if (fromDate && d < fromDate) return false;
          if (toDate && d > toDate) return false;
          return true;
        });
        if (!anyMatches) return false;
      } else {
        const d = getEffectiveDate(p, dateBasis);
        if (fromDate && (!d || d < fromDate)) return false;
        if (toDate && (!d || d > toDate)) return false;
      }
    }
    return true;
  });

  const totalQuantity = filteredPOs.reduce((acc, p) => acc + qty(p), 0);
  const totalValue = filteredPOs.reduce((acc, p) => acc + val(p), 0);
  const totalEarning = filteredPOs.reduce((acc, p) => acc + earn(p), 0);

  const getBuyerName = (bId: string) => buyers.find(b => b.id === bId)?.name || bId;
  const getFactoryName = (fId: string) => factories.find(f => f.id === fId)?.name || fId;

  return (
    <div>
      <div className="np" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
        <h2>Analytical Reports &amp; Exports</h2>
        <button onClick={() => window.print()}>
          💾 Save / Print Report
        </button>
      </div>

      <div className="tabs np">
        <button className={activeTab === 'o' ? 'on' : ''} onClick={() => setActiveTab('o')}>
          📦 Orders Detail
        </button>
        <button className={activeTab === 'pr' ? 'on' : ''} onClick={() => setActiveTab('pr')}>
          💵 Profit &amp; Commission
        </button>
        <button className={activeTab === 'y' ? 'on' : ''} onClick={() => setActiveTab('y')}>
          📅 Performance Breakdown
        </button>
        <button className={activeTab === 'ta' ? 'on' : ''} onClick={() => setActiveTab('ta')}>
          ⏱️ T&amp;A Delay Audit
        </button>
        <button className={activeTab === 'qa' ? 'on' : ''} onClick={() => setActiveTab('qa')}>
          🔍 Quality Summary
        </button>
      </div>

      {/* Filter Control Box */}
      <div className="doc np" style={{ marginBottom: '14px' }}>
        <h4>Report Filters &amp; Date Parameters</h4>
        <div className="g">
          <label>
            Date Basis
            <select value={dateBasis} onChange={e => setDateBasis(e.target.value as any)}>
              <option value="fdel">Factory Delivery Date</option>
              <option value="csd">Customer Delivery Date</option>
              <option value="sd">Actual Ship Date</option>
              <option value="all">Any of the Three Dates</option>
            </select>
          </label>
          <label>
            From Date
            <input
              type="date"
              value={fromDate}
              onChange={e => setFromDate(e.target.value)}
            />
          </label>
          <label>
            To Date
            <input
              type="date"
              value={toDate}
              onChange={e => setToDate(e.target.value)}
            />
          </label>
          <label>
            Season
            <select value={seasonFilter} onChange={e => setSeasonFilter(e.target.value)}>
              <option value="">All Seasons</option>
              {seasons.map(s => <option key={s} value={s}>{s}</option>)}
            </select>
          </label>
          <label>
            PO Status
            <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)}>
              <option value="">All Statuses</option>
              <option value="Open">Open</option>
              <option value="Shipped">Shipped</option>
              <option value="Closed">Closed</option>
            </select>
          </label>
          <label>
            Customer
            <select value={buyerFilter} onChange={e => setBuyerFilter(e.target.value)}>
              <option value="">All Customers</option>
              {buyers.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
            </select>
          </label>
          <label>
            Factory
            <select value={factoryFilter} onChange={e => setFactoryFilter(e.target.value)}>
              <option value="">All Factories</option>
              {factories.map(f => <option key={f.id} value={f.id}>{f.name}</option>)}
            </select>
          </label>
        </div>
      </div>

      {/* Document Print Header */}
      <div className="doc pdoc">
        <div className="lh">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo.png" alt="Sourix Logo" />
          <b>Sourix Sourcing Private Limited</b>
        </div>

        <div className="cqa">
          <div className="qt" style={{ flexDirection: 'column', alignItems: 'center' }}>
            <div className="qt1">
              {activeTab === 'o' && 'PURCHASE ORDERS DETAIL REPORT'}
              {activeTab === 'pr' && 'PROFIT MARGIN & COMMISSION REVENUE REPORT'}
              {activeTab === 'y' && 'YEARLY / MONTHLY PERFORMANCE REPORT'}
              {activeTab === 'ta' && 'TIME & ACTION MILESTONE DELAYS REPORT'}
              {activeTab === 'qa' && 'QUALITY AUDIT & INSPECTION SUMMARY'}
            </div>
            <div className="qt2">
              Season: {seasonFilter || 'All'} &middot; Status: {statusFilter || 'All'}
              {(fromDate || toDate) ? ` · Period: ${fromDate || 'Start'} to ${toDate || 'Present'}` : ''}
            </div>
          </div>

          <div className="wb">
            <div>
              <b>{filteredPOs.length}</b>
              <span>ORDERS IN REPORT</span>
            </div>
            <div>
              <b>{fmt(totalQuantity)}</b>
              <span>TOTAL PIECES</span>
            </div>
            <div>
              <b>${fmt(totalValue)}</b>
              <span>ORDER VALUE</span>
            </div>
            <div>
              <b style={{ color: 'var(--ok)' }}>${fmt(totalEarning)}</b>
              <span>NET EARNING</span>
            </div>
          </div>

          {/* TAB 1: ORDERS DETAIL */}
          {activeTab === 'o' && (
            <table className="qdt">
              <thead>
                <tr>
                  <th>PO #</th>
                  <th>Customer</th>
                  <th>Factory</th>
                  <th>Season</th>
                  <th>Style</th>
                  <th>Qty (pcs)</th>
                  <th>Buyer Value</th>
                  <th>Factory Cost</th>
                  <th>Earning</th>
                  <th>Delivery</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {filteredPOs.map(p => {
                  const q = qty(p);
                  return (
                    <tr key={p.no}>
                      <td><b>{p.no}</b></td>
                      <td>{getBuyerName(p.b)}</td>
                      <td>{getFactoryName(p.f)}</td>
                      <td>{p.season || '-'}</td>
                      <td>{p.style}</td>
                      <td>{fmt(q)}</td>
                      <td>${fmt(val(p))}</td>
                      <td>{p.model === 'Trading' ? `$${fmt(q * p.fp)}` : '-'}</td>
                      <td><b>${fmt(earn(p))}</b></td>
                      <td>{fmtDate(p.fdel)}</td>
                      <td>
                        <span className={`p ${p.status === 'Shipped' ? 'ok' : 'wn'}`}>{p.status}</span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}

          {/* TAB 2: PROFIT & COMMISSION */}
          {activeTab === 'pr' && (
            <table className="qdt">
              <thead>
                <tr>
                  <th>PO #</th>
                  <th>Model</th>
                  <th>Customer</th>
                  <th>Factory</th>
                  <th>Gross Value</th>
                  <th>Factory Cost</th>
                  <th>Margin / Earning</th>
                  <th>Margin %</th>
                  <th>Calculation Basis</th>
                </tr>
              </thead>
              <tbody>
                {filteredPOs.map(p => {
                  const q = qty(p);
                  const v = val(p);
                  const e = earn(p);
                  const pct = v > 0 ? ((e / v) * 100).toFixed(1) : '0';
                  return (
                    <tr key={p.no}>
                      <td><b>{p.no}</b></td>
                      <td>{p.model}</td>
                      <td>{getBuyerName(p.b)}</td>
                      <td>{getFactoryName(p.f)}</td>
                      <td>${fmt(v)}</td>
                      <td>{p.model === 'Trading' ? `$${fmt(q * p.fp)}` : '-'}</td>
                      <td><b>${fmt(e)}</b></td>
                      <td><span className="p ok">{pct}%</span></td>
                      <td style={{ fontSize: '11px', color: '#555' }}>
                        {p.model === 'Trading'
                          ? `Buyer ($${p.bp}) - Factory ($${p.fp})`
                          : `${p.pct}% commission on ${p.cb || 'Buyer'} price`}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}

          {/* TAB 3: YEAR PERFORMANCE */}
          {activeTab === 'y' && (
            <div>
              <h4>Performance by Month</h4>
              <table className="qdt">
                <thead>
                  <tr>
                    <th>Month</th>
                    <th>Orders Count</th>
                    <th>Total Pieces</th>
                    <th>Total Value</th>
                    <th>Estimated Earning</th>
                  </tr>
                </thead>
                <tbody>
                  {Object.entries(
                    filteredPOs.reduce((acc, p) => {
                      const m = p.fdel.slice(0, 7) || '2026-00';
                      if (!acc[m]) acc[m] = { n: 0, q: 0, v: 0, e: 0 };
                      acc[m].n += 1;
                      acc[m].q += qty(p);
                      acc[m].v += val(p);
                      acc[m].e += earn(p);
                      return acc;
                    }, {} as Record<string, { n: number; q: number; v: number; e: number }>)
                  ).map(([month, data]) => (
                    <tr key={month}>
                      <td><b>{month}</b></td>
                      <td>{data.n}</td>
                      <td>{fmt(data.q)} pcs</td>
                      <td>${fmt(data.v)}</td>
                      <td><b>${fmt(data.e)}</b></td>
                    </tr>
                  ))}
                </tbody>
              </table>

              <h4 style={{ marginTop: '16px' }}>Top Buyers Breakdown</h4>
              <table className="qdt">
                <thead>
                  <tr>
                    <th>Customer Name</th>
                    <th>Total Orders</th>
                    <th>Order Volume</th>
                    <th>Total Value</th>
                    <th>Earning</th>
                  </tr>
                </thead>
                <tbody>
                  {buyers.map(b => {
                    const bPOs = filteredPOs.filter(p => p.b === b.id);
                    if (bPOs.length === 0) return null;
                    const bVal = bPOs.reduce((s, p) => s + val(p), 0);
                    const bEarn = bPOs.reduce((s, p) => s + earn(p), 0);
                    return (
                      <tr key={b.id}>
                        <td><b>{b.name}</b></td>
                        <td>{bPOs.length}</td>
                        <td>{fmt(bPOs.reduce((s, p) => s + qty(p), 0))} pcs</td>
                        <td>${fmt(bVal)}</td>
                        <td><b>${fmt(bEarn)}</b></td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {/* TAB 4: T&A DELAYS */}
          {activeTab === 'ta' && (
            <table className="qdt">
              <thead>
                <tr>
                  <th>PO #</th>
                  <th>Customer</th>
                  <th>Factory</th>
                  <th>Delivery Date</th>
                  <th>Milestones Completed</th>
                  <th>Delayed Milestones List</th>
                </tr>
              </thead>
              <tbody>
                {filteredPOs.map(p => {
                  const t = taStat(p, taMap[p.no]);
                  const delayedList = MS.filter((m, i) => {
                    const pl = milestonePlannedDate(p, i);
                    const [st] = tst(pl, taMap[p.no]?.[i]);
                    return st === 'Delayed';
                  }).map(m => m[0]);

                  return (
                    <tr key={p.no}>
                      <td><b>{p.no}</b></td>
                      <td>{getBuyerName(p.b)}</td>
                      <td>{getFactoryName(p.f)}</td>
                      <td>{p.fdel}</td>
                      <td>{t.c} / {MS.length}</td>
                      <td style={{ whiteSpace: 'normal', lineHeight: 1.45, minWidth: '220px' }}>
                        {delayedList.length > 0 ? (
                          <span style={{ color: 'var(--er)', fontWeight: 600, whiteSpace: 'normal', display: 'block' }}>
                            {delayedList.join(', ')}
                          </span>
                        ) : (
                          <span style={{ color: 'var(--ok)', fontWeight: 600 }}>All milestones on time</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}

          {/* TAB 5: QA SUMMARY */}
          {activeTab === 'qa' && (
            <table className="qdt">
              <thead>
                <tr>
                  <th>Supplier / Factory</th>
                  <th>Total Reports</th>
                  <th>Accepted (Pass)</th>
                  <th>Rejected (Fail)</th>
                  <th>Total Major Defects</th>
                  <th>Total Minor Defects</th>
                </tr>
              </thead>
              <tbody>
                {factories.map(f => {
                  const fReports = inspections.filter(ins => {
                    const po = pos.find(p => p.no === ins.po);
                    return po?.f === f.id;
                  });
                  const passed = fReports.filter(r => r.res === 'Accepted').length;
                  const rejected = fReports.filter(r => r.res === 'Rejected').length;
                  const majDef = fReports.reduce((s, r) => s + (r.mj || 0), 0);
                  const minDef = fReports.reduce((s, r) => s + (r.mn || 0), 0);

                  return (
                    <tr key={f.id}>
                      <td><b>{f.name}</b></td>
                      <td>{fReports.length}</td>
                      <td><span className="p ok">{passed}</span></td>
                      <td><span className="p er">{rejected}</span></td>
                      <td>{majDef}</td>
                      <td>{minDef}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}