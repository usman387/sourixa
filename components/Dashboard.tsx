'use client';

import React, { useState } from 'react';
import { Buyer, Factory, PurchaseOrder } from '@/lib/types';
import { fmt, qty, val, earn, taStat, fmtDate } from '@/lib/utils';
import PrintLetterhead from './PrintLetterhead';

interface DashboardProps {
  pos: PurchaseOrder[];
  buyers: Buyer[];
  factories: Factory[];
  taMap: Record<string, Record<number, string>>;
  onOpenPO: (poNo: string) => void;
}

export default function Dashboard({ pos, buyers, factories, taMap, onOpenPO }: DashboardProps) {
  const [showAllPOs, setShowAllPOs] = useState(false);

  const totalQty = pos.reduce((acc, p) => acc + qty(p), 0);
  const totalVal = pos.reduce((acc, p) => acc + val(p), 0);
  const totalEarn = pos.reduce((acc, p) => acc + earn(p), 0);

  const openCount = pos.filter(p => p.status === 'Open').length;
  const shippedCount = pos.filter(p => p.status === 'Shipped').length;
  const closedCount = pos.filter(p => p.status === 'Closed').length;

  const buyerValues = buyers.map(b => {
    const v = pos.filter(p => p.b === b.id).reduce((a, p) => a + val(p), 0);
    return { name: b.name, value: v };
  });

  const maxBuyerVal = Math.max(...buyerValues.map(b => b.value), 1);

  const getBuyerName = (bId: string) => buyers.find(b => b.id === bId)?.name || bId;
  const getFactoryName = (fId: string) => factories.find(f => f.id === fId)?.name || fId;

  return (
    <div>
      <PrintLetterhead title="Executive Dashboard" subtitle="Business Overview, Order Volumes & Execution Status" />

      <div className="hero np">
        <b>Welcome to Sourix ERP</b>
        <br />
        <span>Sourix Sourcing Private Limited · Next.js &amp; PostgreSQL Edition</span>
      </div>

      <h2 className="np">Dashboard</h2>

      {/* KPI Cards */}
      <div className="k">
        <div>
          <b>{pos.length}</b>
          <span>Purchase orders</span>
        </div>
        <div>
          <b>{fmt(totalQty)}</b>
          <span>Pieces ordered</span>
        </div>
        <div>
          <b>${fmt(totalVal)}</b>
          <span>Order value</span>
        </div>
        <div>
          <b>${fmt(totalEarn)}</b>
          <span>Margin + commission</span>
        </div>
      </div>

      {/* Status Breakdown */}
      {/* Status Breakdown */}
      <div className="k" style={{ marginBottom: '16px' }}>
        <div>
          <b style={{ color: 'var(--wn)' }}>{openCount}</b>
          <span>Open POs</span>
        </div>
        <div>
          <b style={{ color: 'var(--er)' }}>{closedCount}</b>
          <span>Closed POs</span>
        </div>
        <div>
          <b style={{ color: 'var(--ok)' }}>{shippedCount}</b>
          <span>Shipped POs</span>
        </div>
      </div>

      {/* Order Value By Buyer */}
      <h3>Order value by customer</h3>
      <div className="tw" style={{ padding: '14px' }}>
        {buyerValues.map(b => (
          <div
            key={b.name}
            style={{
              display: 'grid',
              gridTemplateColumns: '200px 1fr 100px',
              gap: '10px',
              alignItems: 'center',
              margin: '6px 0'
            }}
          >
            <span style={{ fontWeight: 600 }}>{b.name}</span>
            <div className="bar" style={{ width: `${(b.value / maxBuyerVal) * 100}%` }}></div>
            <b style={{ textAlign: 'right' }}>${fmt(b.value)}</b>
          </div>
        ))}
      </div>

      {/* Orders Table */}
      <div className={!showAllPOs ? 'np' : ''} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '20px' }}>
        <h3 style={{ margin: 0 }}>Orders by stage</h3>
        <button className="l np" onClick={() => setShowAllPOs(!showAllPOs)}>
          {showAllPOs ? 'Show Less' : 'View All POs'}
        </button>
      </div>

      {showAllPOs && (
        <div className="tw" style={{ marginTop: '8px' }}>
          <table>
            <thead>
              <tr>
                <th>PO #</th>
                <th>Customer</th>
                <th>Factory</th>
                <th>Model</th>
                <th>Ex-Factory</th>
                <th>Status</th>
                <th>T&amp;A Status</th>
                <th className="np actions-col">Action</th>
              </tr>
            </thead>
            <tbody>
              {pos.map(p => {
                const t = taStat(p, taMap[p.no]);
                return (
                  <tr key={p.no}>
                    <td><b>{p.no}</b></td>
                    <td>{getBuyerName(p.b)}</td>
                    <td>{getFactoryName(p.f)}</td>
                    <td>{p.model}</td>
                    <td>{fmtDate(p.fdel)}</td>
                    <td>
                      <span className={`p ${p.status === 'Shipped' ? 'ok' : p.status === 'Open' ? 'wn' : 'er'}`}>
                        {p.status}
                      </span>
                    </td>
                    <td>
                      {t.d > 0 ? (
                        <span className="p er">Delayed ({t.d})</span>
                      ) : (
                        <span className="p ok">On track ({t.c}/16)</span>
                      )}
                    </td>
                    <td className="np actions-col">
                      <a className="lk" onClick={() => onOpenPO(p.no)}>
                        Open
                      </a>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}