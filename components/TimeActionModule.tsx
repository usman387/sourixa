'use client';

import React, { useState } from 'react';
import { Buyer, Factory, PurchaseOrder } from '@/lib/types';
import { MS, tst, taStat, milestonePlannedDate } from '@/lib/utils';
import { fmtDate } from '@/lib/utils';
interface TimeActionModuleProps {
  pos: PurchaseOrder[];
  buyers: Buyer[];
  factories: Factory[];
  selectedPO: string;
  onSelectPO: (poNo: string) => void;
  taMap: Record<string, Record<number, string>>;
  onUpdateActualDate: (poNo: string, milestoneIndex: number, dateStr: string) => void;
}

export default function TimeActionModule({
  pos,
  buyers,
  factories,
  selectedPO,
  onSelectPO,
  taMap,
  onUpdateActualDate
}: TimeActionModuleProps) {
  const [filterStatus, setFilterStatus] = useState('');
  const [searchPONo, setSearchPONo] = useState('');

  const activePO = pos.find(p => p.no === selectedPO) || pos[0];
  const activeBuyer = buyers.find(b => b.id === activePO?.b) || buyers[0];
  const activeFactory = factories.find(f => f.id === activePO?.f) || factories[0];

  const actualDates = (activePO ? taMap[activePO.no] : null) || {};

  const filteredPOs = pos.filter(p => {
    if (filterStatus && p.status !== filterStatus) return false;
    if (searchPONo && !p.no.toLowerCase().includes(searchPONo.toLowerCase())) return false;
    return true;
  });

  return (
    <div>
      <div className="np" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
        <h2>Time &amp; Action Plan (T&amp;A Critical Path)</h2>
        <button onClick={() => window.print()}>
          💾 Save / Print Schedule
        </button>
      </div>

      <div className="np" style={{ display: 'flex', gap: '12px', alignItems: 'center', marginBottom: '14px', flexWrap: 'wrap' }}>
        <label style={{ maxWidth: '280px' }}>
          Select PO to Trace:
          <select value={selectedPO} onChange={e => onSelectPO(e.target.value)}>
            {pos.map(p => (
              <option key={p.no} value={p.no}>
                {p.no} - {p.style}
              </option>
            ))}
          </select>
        </label>

        <label style={{ width: '180px' }}>
          Filter by Status:
          <select value={filterStatus} onChange={e => setFilterStatus(e.target.value)}>
            <option value="">All Orders</option>
            <option value="Open">Open</option>
            <option value="Shipped">Shipped</option>
            <option value="Closed">Closed</option>
          </select>
        </label>
      </div>

      {activePO && (
        <div className="doc pdoc">
          <div className="lh">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/logo.png" alt="Sourix Logo" />
            <b>Sourix Sourcing Private Limited</b>
          </div>

          <div className="cqa">
            <div className="qt" style={{ justifyContent: 'center' }}>
              <div className="qt1">TIME &amp; ACTION CRITICAL PATH SCHEDULE</div>
            </div>

            <table className="pgt">
              <tbody>
                <tr>
                  <th>PO Number</th>
                  <th>Style &amp; Description</th>
                  <th>Customer</th>
                  <th>Factory</th>
                  <th>Ex-Factory Delivery Date</th>
                </tr>
                <tr>
                  <td><b>{activePO.no}</b></td>
                  <td><b>{activePO.style}</b> - {activePO.desc}</td>
                  <td>{activeBuyer.name}</td>
                  <td>{activeFactory.name}</td>
                  <td><b style={{ color: 'var(--ac)' }}>{fmtDate(activePO.fdel)}</b></td>
                </tr>
              </tbody>
            </table>

            <h4 style={{ marginTop: '14px' }}>Milestones Progress &amp; Deadlines</h4>
            <table className="qdt">
              <thead>
                <tr>
                  <th>#</th>
                  <th>Milestone Name</th>
                  <th>Lead Days</th>
                  <th>Planned Deadline</th>
                  <th>Actual Completion</th>
                  <th>Responsible Owner</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {MS.map((m, idx) => {
                  const plannedDate = milestonePlannedDate(activePO, idx);
                  const actualDate = actualDates[idx] || '';
                  const [statusText, statusClass] = tst(plannedDate, actualDate);

                  return (
                    <tr key={idx}>
                      <td>{idx + 1}</td>
                      <td><b>{m[0]}</b></td>
                      <td>{idx === 0 ? 'PO Date' : m[1] >= 0 ? `-${m[1]} d` : `+${Math.abs(m[1])} d`}</td>
                      <td><b>{fmtDate(plannedDate)}</b></td>
                      <td>
                        <input
                          type="date"
                          style={{ width: '130px', padding: '2px 4px' }}
                          value={actualDate}
                          onChange={e => onUpdateActualDate(activePO.no, idx, e.target.value)}
                        />
                      </td>
                      <td>{m[2]}</td>
                      <td>
                        <span className={`p ${statusClass}`}>
                          {statusText}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Overview Table of All Orders */}
      <div className="np">
      <h3 style={{ marginTop: '24px' }}>All Orders T&amp;A Overview</h3>
      <div className="tw">
        <table>
          <thead>
            <tr>
              <th>PO #</th>
              <th>Status</th>
              <th>Ex-Factory Date</th>
              <th>Customer</th>
              <th>Factory</th>
              <th>Completed Milestones</th>
              <th>Delayed Steps</th>
              <th className="np actions-col">Action</th>
            </tr>
          </thead>
          <tbody>
            {filteredPOs.map(p => {
              const bName = buyers.find(b => b.id === p.b)?.name || p.b;
              const fName = factories.find(f => f.id === p.f)?.name || p.f;
              const t = taStat(p, taMap[p.no]);
              return (
                <tr key={p.no}>
                  <td><b>{p.no}</b></td>
                  <td>
                    <span className={`p ${p.status === 'Shipped' ? 'ok' : 'wn'}`}>{p.status}</span>
                  </td>
                  <td>{fmtDate(p.fdel)}</td>
                  <td>{bName}</td>
                  <td>{fName}</td>
                  <td><b>{t.c}</b> / {MS.length}</td>
                  <td>
                    {t.d > 0 ? (
                      <span className="p er">{t.d} delayed</span>
                    ) : (
                      <span className="p ok">None (on schedule)</span>
                    )}
                  </td>
                  <td className="np actions-col">
                    <a className="lk" onClick={() => onSelectPO(p.no)}>
                      Trace Schedule
                    </a>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
    </div>
  );
}