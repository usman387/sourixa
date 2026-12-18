'use client';

import React, { useState } from 'react';
import { Account, JournalEntry, PaymentReceipt, Buyer, Factory, PurchaseOrder } from '@/lib/types';
import { fmt, fmtDate } from '@/lib/utils';
import PrintLetterhead from './PrintLetterhead';

interface AccountsModuleProps {
  accounts: Account[];
  journalEntries: JournalEntry[];
  payments: PaymentReceipt[];
  buyers: Buyer[];
  factories: Factory[];
  pos: PurchaseOrder[];
  onSaveAccount: (account: Partial<Account>) => void;
  onSaveJournalEntry: (entry: Partial<JournalEntry>) => void;
  onSavePayment: (payment: Partial<PaymentReceipt>) => void;
}

export default function AccountsModule({
  accounts,
  journalEntries,
  payments,
  buyers,
  factories,
  pos,
  onSaveAccount,
  onSaveJournalEntry,
  onSavePayment
}: AccountsModuleProps) {
  const [activeTab, setActiveTab] = useState<'coa' | 'jv' | 'pay' | 'tb' | 'gl' | 'pl' | 'bs'>('coa');

  // Chart of accounts state
  const [accountCategoryFilter, setAccountCategoryFilter] = useState('ALL');
  const [isAddAccountOpen, setIsAddAccountOpen] = useState(false);
  const [accForm, setAccForm] = useState<Partial<Account>>({
    code: '',
    name: '',
    type: 'ASSET',
    category: 'Current Assets',
    currency: 'PKR',
    description: ''
  });

  // Journal Entry State
  const [isNewJVOpen, setIsNewJVOpen] = useState(false);
  const [jvForm, setJvForm] = useState<{
    entryNumber: string;
    date: string;
    reference: string;
    description: string;
    poNo: string;
    lines: Array<{ accountId: string; description: string; debit: number; credit: number }>;
  }>({
    entryNumber: `JV-2026-${String(journalEntries.length + 1).padStart(4, '0')}`,
    date: new Date().toISOString().slice(0, 10),
    reference: '',
    description: '',
    poNo: '',
    lines: [
      { accountId: accounts[0]?.id || '', description: '', debit: 0, credit: 0 },
      { accountId: accounts[1]?.id || '', description: '', debit: 0, credit: 0 }
    ]
  });

  // Payment / Receipt Form State
  const [isNewPayOpen, setIsNewPayOpen] = useState(false);
  const [payForm, setPayForm] = useState<Partial<PaymentReceipt>>({
    voucherNo: `PR-2026-${String(payments.length + 1).padStart(3, '0')}`,
    type: 'RECEIPT',
    date: new Date().toISOString().slice(0, 10),
    partyName: buyers[0]?.name || '',
    partyType: 'BUYER',
    amount: 5000,
    currency: 'USD',
    exchangeRate: 280,
    amountPkr: 1400000,
    paymentMethod: 'Bank Transfer',
    bankAccount: 'Meezan Bank Current A/c',
    referencePoNo: pos[0]?.no || '',
    memo: 'Export payment receipt'
  });

  // General Ledger State
  const [glAccountId, setGlAccountId] = useState(accounts[0]?.id || '');
  const [glFromDate, setGlFromDate] = useState('2026-01-01');
  const [glToDate, setGlToDate] = useState('2026-12-31');

  // Trial Balance & Statements State
  const [statementDate, setStatementDate] = useState(new Date().toISOString().slice(0, 10));

  // --- Calculations for Trial Balance ---
  const accountBalances: Record<string, { debit: number; credit: number }> = {};
  accounts.forEach(a => {
    accountBalances[a.id] = { debit: 0, credit: 0 };
  });

  journalEntries.forEach(entry => {
    if (entry.status === 'Posted' && (!statementDate || entry.date <= statementDate)) {
      entry.lines?.forEach(line => {
        if (!accountBalances[line.accountId]) {
          accountBalances[line.accountId] = { debit: 0, credit: 0 };
        }
        accountBalances[line.accountId].debit += Number(line.debit) || 0;
        accountBalances[line.accountId].credit += Number(line.credit) || 0;
      });
    }
  });

  // Trial Balance Rows
  let tbGrandDebit = 0;
  let tbGrandCredit = 0;

  const trialBalanceRows = accounts.map(a => {
    const b = accountBalances[a.id] || { debit: 0, credit: 0 };
    const net = b.debit - b.credit;
    let d = 0;
    let c = 0;

    if (['ASSET', 'EXPENSE'].includes(a.type)) {
      if (net >= 0) d = net;
      else c = Math.abs(net);
    } else {
      const netCred = b.credit - b.debit;
      if (netCred >= 0) c = netCred;
      else d = Math.abs(netCred);
    }

    tbGrandDebit += d;
    tbGrandCredit += c;

    return {
      ...a,
      debit: d,
      credit: c
    };
  }).filter(r => r.debit > 0 || r.credit > 0);

  // --- Calculations for Profit & Loss (Income Statement) ---
  const revenueAccounts = accounts.filter(a => a.type === 'REVENUE').map(a => {
    const b = accountBalances[a.id] || { debit: 0, credit: 0 };
    return { ...a, amount: b.credit - b.debit };
  });

  const cogsAccounts = accounts.filter(a => a.type === 'EXPENSE' && a.category === 'Cost of Sales').map(a => {
    const b = accountBalances[a.id] || { debit: 0, credit: 0 };
    return { ...a, amount: b.debit - b.credit };
  });

  const opexAccounts = accounts.filter(a => a.type === 'EXPENSE' && a.category !== 'Cost of Sales').map(a => {
    const b = accountBalances[a.id] || { debit: 0, credit: 0 };
    return { ...a, amount: b.debit - b.credit };
  });

  const totalRevenue = revenueAccounts.reduce((sum, a) => sum + a.amount, 0);
  const totalCogs = cogsAccounts.reduce((sum, a) => sum + a.amount, 0);
  const grossProfit = totalRevenue - totalCogs;
  const totalOpex = opexAccounts.reduce((sum, a) => sum + a.amount, 0);
  const netIncome = grossProfit - totalOpex;

  // --- Calculations for Balance Sheet ---
  const currentAssets = accounts.filter(a => a.type === 'ASSET' && a.category === 'Current Assets').map(a => {
    const b = accountBalances[a.id] || { debit: 0, credit: 0 };
    return { ...a, amount: b.debit - b.credit };
  });

  const fixedAssets = accounts.filter(a => a.type === 'ASSET' && a.category === 'Fixed Assets').map(a => {
    const b = accountBalances[a.id] || { debit: 0, credit: 0 };
    return { ...a, amount: b.debit - b.credit };
  });

  const currentLiabilities = accounts.filter(a => a.type === 'LIABILITY').map(a => {
    const b = accountBalances[a.id] || { debit: 0, credit: 0 };
    return { ...a, amount: b.credit - b.debit };
  });

  const equityAccounts = accounts.filter(a => a.type === 'EQUITY').map(a => {
    const b = accountBalances[a.id] || { debit: 0, credit: 0 };
    return { ...a, amount: b.credit - b.debit };
  });

  const totalAssets = currentAssets.reduce((s, a) => s + a.amount, 0) + fixedAssets.reduce((s, a) => s + a.amount, 0);
  const totalLiabilities = currentLiabilities.reduce((s, a) => s + a.amount, 0);
  const totalEquity = equityAccounts.reduce((s, a) => s + a.amount, 0) + netIncome;
  const totalLiabAndEquity = totalLiabilities + totalEquity;

  // --- General Ledger Selected Account Rows ---
  const selectedGlAcc = accounts.find(a => a.id === glAccountId) || accounts[0];
  let glRunning = 0;
  const glTransactions: any[] = [];

  journalEntries.forEach(entry => {
    entry.lines?.forEach(l => {
      if (l.accountId === selectedGlAcc?.id) {
        const d = Number(l.debit) || 0;
        const c = Number(l.credit) || 0;
        const delta = ['ASSET', 'EXPENSE'].includes(selectedGlAcc.type) ? d - c : c - d;
        if (entry.date >= glFromDate && entry.date <= glToDate) {
          glRunning += delta;
          glTransactions.push({
            id: l.id || Math.random(),
            date: entry.date,
            entryNumber: entry.entryNumber,
            reference: entry.reference,
            description: l.description || entry.description,
            debit: d,
            credit: c,
            running: glRunning
          });
        }
      }
    });
  });

  // Handlers
  const handleAddAccountSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!accForm.code || !accForm.name) {
      alert('Account code and name are required');
      return;
    }
    onSaveAccount(accForm);
    setIsAddAccountOpen(false);
    setAccForm({ code: '', name: '', type: 'ASSET', category: 'Current Assets', currency: 'PKR', description: '' });
  };

  const handleJVLineChange = (index: number, field: string, val: any) => {
    const updated = [...jvForm.lines];
    updated[index] = { ...updated[index], [field]: val };
    setJvForm({ ...jvForm, lines: updated });
  };

  const handleAddJVLine = () => {
    setJvForm(prev => ({
      ...prev,
      lines: [...prev.lines, { accountId: accounts[0]?.id || '', description: '', debit: 0, credit: 0 }]
    }));
  };

  const handleRemoveJVLine = (idx: number) => {
    if (jvForm.lines.length <= 2) {
      alert('A journal entry must contain at least 2 lines');
      return;
    }
    setJvForm(prev => ({
      ...prev,
      lines: prev.lines.filter((_, i) => i !== idx)
    }));
  };

  const handleJVSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const totD = jvForm.lines.reduce((s, l) => s + (Number(l.debit) || 0), 0);
    const totC = jvForm.lines.reduce((s, l) => s + (Number(l.credit) || 0), 0);

    if (Math.abs(totD - totC) > 0.01) {
      alert(`Unbalanced Journal Entry! Total Debits (${totD.toFixed(2)}) must equal Total Credits (${totC.toFixed(2)}). Difference: ${(totD - totC).toFixed(2)}`);
      return;
    }

    onSaveJournalEntry({
      ...jvForm,
      status: 'Posted',
      lines: jvForm.lines.map(l => {
        const accObj = accounts.find(a => a.id === l.accountId);
        return {
          ...l,
          accountCode: accObj?.code || '',
          accountName: accObj?.name || ''
        };
      })
    });

    alert('Journal Voucher posted successfully!');
    setIsNewJVOpen(false);
  };

  const handlePaymentSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const rate = Number(payForm.exchangeRate) || 280;
    const pkr = (payForm.currency === 'PKR') ? Number(payForm.amount) : Number(payForm.amount) * rate;

    onSavePayment({
      ...payForm,
      amountPkr: pkr
    });

    alert('Payment voucher recorded successfully!');
    setIsNewPayOpen(false);
  };

  return (
    <div>
      <div className="np" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
        <h2>Accounts &amp; Financial Management</h2>
        <button onClick={() => window.print()}>
          💾 Save / Print Statement
        </button>
      </div>

      <div className="tabs np">
        <button className={activeTab === 'coa' ? 'on' : ''} onClick={() => setActiveTab('coa')}>
          🗂️ Chart of Accounts
        </button>
        <button className={activeTab === 'jv' ? 'on' : ''} onClick={() => setActiveTab('jv')}>
          📝 Journal Vouchers
        </button>
        <button className={activeTab === 'pay' ? 'on' : ''} onClick={() => setActiveTab('pay')}>
          💵 Cash &amp; Bank Book
        </button>
        <button className={activeTab === 'tb' ? 'on' : ''} onClick={() => setActiveTab('tb')}>
          ⚖️ Trial Balance
        </button>
        <button className={activeTab === 'gl' ? 'on' : ''} onClick={() => setActiveTab('gl')}>
          📖 General Ledger
        </button>
        <button className={activeTab === 'pl' ? 'on' : ''} onClick={() => setActiveTab('pl')}>
          📈 Profit &amp; Loss
        </button>
        <button className={activeTab === 'bs' ? 'on' : ''} onClick={() => setActiveTab('bs')}>
          🏛️ Balance Sheet
        </button>
      </div>

      {/* 1. CHART OF ACCOUNTS */}
      {activeTab === 'coa' && (
        <div>
          <PrintLetterhead title="Chart of Accounts" subtitle="General Ledger Account Master Directory" />
          <div className="np" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px', flexWrap: 'wrap', gap: '8px' }}>
            <div style={{ display: 'flex', gap: '6px' }}>
              {['ALL', 'ASSET', 'LIABILITY', 'EQUITY', 'REVENUE', 'EXPENSE'].map(cat => (
                <button
                  key={cat}
                  className={accountCategoryFilter === cat ? 's' : 'l'}
                  onClick={() => setAccountCategoryFilter(cat)}
                  style={{ padding: '4px 10px', fontSize: '12px' }}
                >
                  {cat}
                </button>
              ))}
            </div>
            <button className="s" onClick={() => setIsAddAccountOpen(!isAddAccountOpen)}>
              + New General Ledger Account
            </button>
          </div>

          {/* Add Account Modal Form */}
          {isAddAccountOpen && (
            <div className="fb np" style={{ marginBottom: '14px' }}>
              <h3>Add New General Ledger Account</h3>
              <form onSubmit={handleAddAccountSubmit}>
                <div className="g">
                  <label>
                    Account Code (e.g. 1040, 5050)*
                    <input
                      value={accForm.code || ''}
                      onChange={e => setAccForm({ ...accForm, code: e.target.value })}
                      required
                    />
                  </label>
                  <label>
                    Account Title / Name*
                    <input
                      value={accForm.name || ''}
                      onChange={e => setAccForm({ ...accForm, name: e.target.value })}
                      required
                    />
                  </label>
                  <label>
                    Account Type*
                    <select
                      value={accForm.type}
                      onChange={e => setAccForm({ ...accForm, type: e.target.value as any })}
                    >
                      <option value="ASSET">ASSET</option>
                      <option value="LIABILITY">LIABILITY</option>
                      <option value="EQUITY">EQUITY</option>
                      <option value="REVENUE">REVENUE</option>
                      <option value="EXPENSE">EXPENSE</option>
                    </select>
                  </label>
                  <label>
                    Category Group
                    <input
                      value={accForm.category || ''}
                      onChange={e => setAccForm({ ...accForm, category: e.target.value })}
                    />
                  </label>
                  <label>
                    Currency
                    <select
                      value={accForm.currency}
                      onChange={e => setAccForm({ ...accForm, currency: e.target.value })}
                    >
                      <option value="PKR">PKR (Pakistani Rupee)</option>
                      <option value="USD">USD (US Dollar)</option>
                      <option value="EUR">EUR (Euro)</option>
                    </select>
                  </label>
                  <label>
                    Description / Purpose
                    <input
                      value={accForm.description || ''}
                      onChange={e => setAccForm({ ...accForm, description: e.target.value })}
                    />
                  </label>
                </div>
                <div style={{ marginTop: '10px' }}>
                  <button type="submit" className="s">
                    Save Account
                  </button>
                  <button type="button" className="l" onClick={() => setIsAddAccountOpen(false)}>
                    Cancel
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* Accounts Grid */}
          <div className="acc-grid np">
            {['ASSET', 'LIABILITY', 'EQUITY', 'REVENUE', 'EXPENSE'].map(type => {
              const typeAccs = accounts.filter(a => a.type === type);
              return (
                <div key={type} className={`acc-card ${type.toLowerCase()}`}>
                  <span style={{ fontSize: '11px', color: 'var(--mu)', textTransform: 'uppercase', fontWeight: 600 }}>
                    {type}
                  </span>
                  <b style={{ fontSize: '18px', display: 'block', margin: '4px 0' }}>
                    {typeAccs.length} Accounts
                  </b>
                  <span style={{ fontSize: '12px' }}>
                    Codes {typeAccs[0]?.code || '-'} to {typeAccs[typeAccs.length - 1]?.code || '-'}
                  </span>
                </div>
              );
            })}
          </div>

          <div className="tw">
            <table>
              <thead>
                <tr>
                  <th>Code</th>
                  <th>Account Title</th>
                  <th>Type</th>
                  <th>Sub-Category</th>
                  <th>Currency</th>
                  <th>Status</th>
                  <th className="np actions-col">Action</th>
                </tr>
              </thead>
              <tbody>
                {accounts
                  .filter(a => accountCategoryFilter === 'ALL' || a.type === accountCategoryFilter)
                  .map(a => (
                    <tr key={a.id}>
                      <td><b>{a.code}</b></td>
                      <td><b>{a.name}</b></td>
                      <td>
                        <span className={`p ${['ASSET', 'REVENUE'].includes(a.type) ? 'ok' : 'wn'}`}>
                          {a.type}
                        </span>
                      </td>
                      <td>{a.category}</td>
                      <td>{a.currency}</td>
                      <td>
                        <span className="p ok">Active</span>
                      </td>
                      <td className="np actions-col">
                        <a
                          className="lk"
                          onClick={() => {
                            setGlAccountId(a.id);
                            setActiveTab('gl');
                          }}
                        >
                          View Ledger
                        </a>
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 2. JOURNAL VOUCHERS */}
      {activeTab === 'jv' && (
        <div>
          <PrintLetterhead title="General Journal Vouchers" subtitle="Double-Entry Bookkeeping Register" />
          <div className="wb" style={{ marginBottom: '12px' }}>
            <div>
              <b>{journalEntries.length}</b>
              <span>TOTAL VOUCHERS</span>
            </div>
            <div>
              <b>PKR {fmt(journalEntries.reduce((acc, jv) => acc + (jv.lines || []).reduce((s, l) => s + (Number(l.debit) || 0), 0), 0))}</b>
              <span>TOTAL DEBITS</span>
            </div>
            <div>
              <b>PKR {fmt(journalEntries.reduce((acc, jv) => acc + (jv.lines || []).reduce((s, l) => s + (Number(l.credit) || 0), 0), 0))}</b>
              <span>TOTAL CREDITS</span>
            </div>
            <div>
              <b style={{ color: 'var(--ok)' }}>BALANCED</b>
              <span>AUDIT STATUS</span>
            </div>
          </div>
          <div className="np" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
            <h3>General Journal Vouchers (Double-Entry Bookkeeping)</h3>
            <button className="s" onClick={() => setIsNewJVOpen(!isNewJVOpen)}>
              + Create Journal Voucher
            </button>
          </div>

          {/* New JV Form */}
          {isNewJVOpen && (
            <div className="fb np" style={{ marginBottom: '16px' }}>
              <h4>Post New Journal Entry</h4>
              <form onSubmit={handleJVSubmit}>
                <div className="g">
                  <label>
                    Voucher Number*
                    <input
                      value={jvForm.entryNumber}
                      onChange={e => setJvForm({ ...jvForm, entryNumber: e.target.value })}
                      required
                    />
                  </label>
                  <label>
                    Voucher Date*
                    <input
                      type="date"
                      value={jvForm.date}
                      onChange={e => setJvForm({ ...jvForm, date: e.target.value })}
                      required
                    />
                  </label>
                  <label>
                    Reference (PO / Invoice / Bill)
                    <input
                      placeholder="e.g. PO-2026-001 or CI-2026-001"
                      value={jvForm.reference}
                      onChange={e => setJvForm({ ...jvForm, reference: e.target.value })}
                    />
                  </label>
                  <label>
                    Description / Narration*
                    <input
                      placeholder="Describe financial transaction..."
                      value={jvForm.description}
                      onChange={e => setJvForm({ ...jvForm, description: e.target.value })}
                      required
                    />
                  </label>
                </div>

                {/* Lines Table */}
                <h4 style={{ marginTop: '12px' }}>Voucher Account Debits &amp; Credits</h4>
                <div className="tw">
                  <table>
                    <thead>
                      <tr>
                        <th>Account</th>
                        <th>Line Description</th>
                        <th style={{ width: '120px' }}>Debit</th>
                        <th style={{ width: '120px' }}>Credit</th>
                        <th style={{ width: '40px' }}></th>
                      </tr>
                    </thead>
                    <tbody>
                      {jvForm.lines.map((line, idx) => (
                        <tr key={idx}>
                          <td>
                            <select
                              value={line.accountId}
                              onChange={e => handleJVLineChange(idx, 'accountId', e.target.value)}
                            >
                              {accounts.map(acc => (
                                <option key={acc.id} value={acc.id}>
                                  {acc.code} - {acc.name} ({acc.currency})
                                </option>
                              ))}
                            </select>
                          </td>
                          <td>
                            <input
                              placeholder="Line remarks"
                              value={line.description}
                              onChange={e => handleJVLineChange(idx, 'description', e.target.value)}
                            />
                          </td>
                          <td>
                            <input
                              type="number"
                              step="any"
                              value={line.debit || ''}
                              onChange={e => handleJVLineChange(idx, 'debit', parseFloat(e.target.value) || 0)}
                            />
                          </td>
                          <td>
                            <input
                              type="number"
                              step="any"
                              value={line.credit || ''}
                              onChange={e => handleJVLineChange(idx, 'credit', parseFloat(e.target.value) || 0)}
                            />
                          </td>
                          <td>
                            <button
                              type="button"
                              className="l"
                              onClick={() => handleRemoveJVLine(idx)}
                              style={{ padding: '2px 6px' }}
                            >
                              ✕
                            </button>
                          </td>
                        </tr>
                      ))}
                      <tr className="t">
                        <td colSpan={2}><b>Total Voucher Balancing</b></td>
                        <td>
                          <b>
                            {fmt(jvForm.lines.reduce((s, l) => s + (Number(l.debit) || 0), 0))}
                          </b>
                        </td>
                        <td>
                          <b>
                            {fmt(jvForm.lines.reduce((s, l) => s + (Number(l.credit) || 0), 0))}
                          </b>
                        </td>
                        <td></td>
                      </tr>
                    </tbody>
                  </table>
                </div>

                <div style={{ display: 'flex', gap: '8px', marginTop: '10px' }}>
                  <button type="button" className="l" onClick={handleAddJVLine}>
                    + Add Line
                  </button>
                  <button type="submit" className="s">
                    Post Journal Voucher
                  </button>
                  <button type="button" className="l" onClick={() => setIsNewJVOpen(false)}>
                    Cancel
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* Posted Vouchers List */}
          <div className="tw">
            <table>
              <thead>
                <tr>
                  <th>Voucher #</th>
                  <th>Date</th>
                  <th>Reference</th>
                  <th>Description</th>
                  <th>Status</th>
                  <th>Total Amount</th>
                  <th>Lines Count</th>
                </tr>
              </thead>
              <tbody>
                {journalEntries.map(jv => {
                  const totD = (jv.lines || []).reduce((s, l) => s + (Number(l.debit) || 0), 0);
                  return (
                    <tr key={jv.id}>
                      <td><b>{jv.entryNumber}</b></td>
                      <td>{fmtDate(jv.date)}</td>
                      <td>{jv.reference || '-'}</td>
                      <td>{jv.description}</td>
                      <td>
                        <span className="p ok">{jv.status}</span>
                      </td>
                      <td><b>{fmt(totD)}</b></td>
                      <td>{(jv.lines || []).length} accounts</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 3. CASH & BANK BOOK / PAYMENTS & RECEIPTS */}
      {activeTab === 'pay' && (
        <div>
          <PrintLetterhead title="Cash &amp; Bank Book" subtitle="Receipts &amp; Payments Register (PKR Equivalent)" />
          <div className="wb" style={{ marginBottom: '12px' }}>
            <div>
              <b>{payments.length}</b>
              <span>TRANSACTIONS</span>
            </div>
            <div>
              <b style={{ color: 'var(--ok)' }}>PKR {fmt(payments.filter(p => p.type === 'RECEIPT').reduce((acc, p) => acc + (Number(p.amountPkr) || 0), 0))}</b>
              <span>TOTAL RECEIPTS</span>
            </div>
            <div>
              <b style={{ color: 'var(--wn)' }}>PKR {fmt(payments.filter(p => p.type === 'PAYMENT').reduce((acc, p) => acc + (Number(p.amountPkr) || 0), 0))}</b>
              <span>TOTAL PAYMENTS</span>
            </div>
            <div>
              <b>PKR {fmt(payments.filter(p => p.type === 'RECEIPT').reduce((acc, p) => acc + (Number(p.amountPkr) || 0), 0) - payments.filter(p => p.type === 'PAYMENT').reduce((acc, p) => acc + (Number(p.amountPkr) || 0), 0))}</b>
              <span>NET CASH FLOW</span>
            </div>
          </div>
          <div className="np" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
            <h3>Cash &amp; Bank Transactions (Receipts &amp; Payments)</h3>
            <button className="s" onClick={() => setIsNewPayOpen(!isNewPayOpen)}>
              + Record Payment / Receipt
            </button>
          </div>

          {isNewPayOpen && (
            <div className="fb np" style={{ marginBottom: '16px' }}>
              <h4>Record Customer Receipt / Supplier Payment</h4>
              <form onSubmit={handlePaymentSubmit}>
                <div className="g">
                  <label>
                    Voucher Type*
                    <select
                      value={payForm.type}
                      onChange={e => setPayForm({ ...payForm, type: e.target.value as any })}
                    >
                      <option value="RECEIPT">Customer Receipt (Payment Received)</option>
                      <option value="PAYMENT">Supplier Payment (Paid to Factory)</option>
                      <option value="EXPENSE">Expense Payment (Office / Shipping)</option>
                    </select>
                  </label>
                  <label>
                    Voucher No.*
                    <input
                      value={payForm.voucherNo}
                      onChange={e => setPayForm({ ...payForm, voucherNo: e.target.value })}
                      required
                    />
                  </label>
                  <label>
                    Date*
                    <input
                      type="date"
                      value={payForm.date}
                      onChange={e => setPayForm({ ...payForm, date: e.target.value })}
                      required
                    />
                  </label>
                  <label>
                    Party Name*
                    <input
                      placeholder="Customer or Supplier name"
                      value={payForm.partyName}
                      onChange={e => setPayForm({ ...payForm, partyName: e.target.value })}
                      required
                    />
                  </label>
                  <label>
                    Amount*
                    <input
                      type="number"
                      step="any"
                      value={payForm.amount || ''}
                      onChange={e => setPayForm({ ...payForm, amount: parseFloat(e.target.value) || 0 })}
                      required
                    />
                  </label>
                  <label>
                    Currency
                    <select
                      value={payForm.currency}
                      onChange={e => setPayForm({ ...payForm, currency: e.target.value })}
                    >
                      <option value="USD">USD ($)</option>
                      <option value="EUR">EUR (€)</option>
                      <option value="PKR">PKR (Rs)</option>
                    </select>
                  </label>
                  <label>
                    Exchange Rate to PKR
                    <input
                      type="number"
                      step="any"
                      value={payForm.exchangeRate}
                      onChange={e => setPayForm({ ...payForm, exchangeRate: parseFloat(e.target.value) || 280 })}
                    />
                  </label>
                  <label>
                    Payment Method
                    <select
                      value={payForm.paymentMethod}
                      onChange={e => setPayForm({ ...payForm, paymentMethod: e.target.value })}
                    >
                      <option value="Bank Transfer">Bank Wire Transfer (TT)</option>
                      <option value="L/C Payment">Letter of Credit (L/C)</option>
                      <option value="Cash">Cash in Hand</option>
                      <option value="Cheque">Bank Cheque</option>
                    </select>
                  </label>
                  <label>
                    Bank Account
                    <input
                      value={payForm.bankAccount || ''}
                      onChange={e => setPayForm({ ...payForm, bankAccount: e.target.value })}
                    />
                  </label>
                  <label>
                    Reference PO Number
                    <input
                      placeholder="e.g. PO-2026-001"
                      value={payForm.referencePoNo || ''}
                      onChange={e => setPayForm({ ...payForm, referencePoNo: e.target.value })}
                    />
                  </label>
                </div>
                <div style={{ marginTop: '10px' }}>
                  <button type="submit" className="s">
                    Save Voucher
                  </button>
                  <button type="button" className="l" onClick={() => setIsNewPayOpen(false)}>
                    Cancel
                  </button>
                </div>
              </form>
            </div>
          )}

          <div className="tw">
            <table>
              <thead>
                <tr>
                  <th>Voucher #</th>
                  <th>Type</th>
                  <th>Date</th>
                  <th>Party Name</th>
                  <th>Amount</th>
                  <th>Currency</th>
                  <th>PKR Equivalent</th>
                  <th>Payment Method</th>
                  <th>Reference PO</th>
                </tr>
              </thead>
              <tbody>
                {payments.map(p => (
                  <tr key={p.id || p.voucherNo}>
                    <td><b>{p.voucherNo}</b></td>
                    <td>
                      <span className={`p ${p.type === 'RECEIPT' ? 'ok' : 'wn'}`}>
                        {p.type}
                      </span>
                    </td>
                    <td>{fmtDate(p.date)}</td>
                    <td><b>{p.partyName}</b></td>
                    <td>{fmt(p.amount)}</td>
                    <td>{p.currency}</td>
                    <td><b>PKR {fmt(p.amountPkr)}</b></td>
                    <td>{p.paymentMethod}</td>
                    <td>{p.referencePoNo || '-'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 4. TRIAL BALANCE */}
      {activeTab === 'tb' && (
        <div className="doc pdoc">
          <div className="lh">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/logo.png" alt="Sourix Logo" />
            <b>Sourix Sourcing Private Limited</b>
          </div>

          <div className="cqa">
            <div className="qt" style={{ flexDirection: 'column', alignItems: 'center' }}>
              <div className="qt1">TRIAL BALANCE (GENERAL LEDGER TRIAL SUMMARY)</div>
              <div className="qt2">As of Date: {statementDate} &middot; Reporting Currency: PKR</div>
            </div>

            <div className="np" style={{ marginBottom: '10px', display: 'flex', gap: '8px', alignItems: 'center' }}>
              <label style={{ display: 'inline-flex', gap: '6px', alignItems: 'center' }}>
                As of Date:
                <input
                  type="date"
                  value={statementDate}
                  onChange={e => setStatementDate(e.target.value)}
                  style={{ width: '150px' }}
                />
              </label>
            </div>

            {/* Balancing Verification Banner */}
            <div
              style={{
                background: Math.abs(tbGrandDebit - tbGrandCredit) < 0.01 ? '#e3f4ea' : '#fbe3e0',
                border: `1px solid ${Math.abs(tbGrandDebit - tbGrandCredit) < 0.01 ? 'var(--ok)' : 'var(--er)'}`,
                padding: '8px 14px',
                borderRadius: '6px',
                marginBottom: '14px',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center'
              }}
            >
              <div>
                <strong>Trial Balance Status: </strong>
                {Math.abs(tbGrandDebit - tbGrandCredit) < 0.01 ? (
                  <span style={{ color: 'var(--ok)', fontWeight: 700 }}>
                    ✔ BALANCED — Total Debits Equal Total Credits
                  </span>
                ) : (
                  <span style={{ color: 'var(--er)', fontWeight: 700 }}>
                    ✕ UNBALANCED — Difference of {fmt(Math.abs(tbGrandDebit - tbGrandCredit))} detected
                  </span>
                )}
              </div>
              <div style={{ fontSize: '13px', fontWeight: 600 }}>
                Debits: {fmt(tbGrandDebit)} | Credits: {fmt(tbGrandCredit)}
              </div>
            </div>

            <table className="qdt">
              <thead>
                <tr>
                  <th style={{ width: '90px' }}>Account Code</th>
                  <th>Account Title</th>
                  <th style={{ width: '110px' }}>Type</th>
                  <th>Category</th>
                  <th style={{ width: '130px', textAlign: 'right' }}>Debit Balance</th>
                  <th style={{ width: '130px', textAlign: 'right' }}>Credit Balance</th>
                </tr>
              </thead>
              <tbody>
                {trialBalanceRows.map(row => (
                  <tr key={row.id}>
                    <td><b>{row.code}</b></td>
                    <td>{row.name}</td>
                    <td><span className="role-pill">{row.type}</span></td>
                    <td>{row.category}</td>
                    <td style={{ textAlign: 'right' }}>
                      {row.debit > 0 ? <b>{fmt(row.debit)}</b> : '-'}
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      {row.credit > 0 ? <b>{fmt(row.credit)}</b> : '-'}
                    </td>
                  </tr>
                ))}
                <tr className="t" style={{ fontSize: '14px' }}>
                  <td colSpan={4} style={{ textAlign: 'right' }}>
                    <b>Grand Totals</b>
                  </td>
                  <td style={{ textAlign: 'right' }}>
                    <b>{fmt(tbGrandDebit)}</b>
                  </td>
                  <td style={{ textAlign: 'right' }}>
                    <b>{fmt(tbGrandCredit)}</b>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 5. GENERAL LEDGER */}
      {activeTab === 'gl' && (
        <div className="doc pdoc">
          <div className="lh">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/logo.png" alt="Sourix Logo" />
            <b>Sourix Sourcing Private Limited</b>
          </div>

          <div className="cqa">
            <div className="qt" style={{ flexDirection: 'column', alignItems: 'center' }}>
              <div className="qt1">GENERAL LEDGER ACCOUNT STATEMENT</div>
              <div className="qt2">
                Account: {selectedGlAcc ? `${selectedGlAcc.code} - ${selectedGlAcc.name}` : glAccountId}
                {(glFromDate || glToDate) ? ` | Period: ${glFromDate || 'Start'} to ${glToDate || statementDate}` : ` | As of: ${statementDate}`}
              </div>
            </div>

            <div className="np" style={{ display: 'flex', gap: '12px', alignItems: 'center', marginBottom: '14px', flexWrap: 'wrap' }}>
              <label style={{ width: '280px' }}>
                Account:
                <select value={glAccountId} onChange={e => setGlAccountId(e.target.value)}>
                  {accounts.map(a => (
                    <option key={a.id} value={a.id}>
                      {a.code} - {a.name} ({a.type})
                    </option>
                  ))}
                </select>
              </label>

              <label style={{ width: '150px' }}>
                From Date:
                <input
                  type="date"
                  value={glFromDate}
                  onChange={e => setGlFromDate(e.target.value)}
                />
              </label>

              <label style={{ width: '150px' }}>
                To Date:
                <input
                  type="date"
                  value={glToDate}
                  onChange={e => setGlToDate(e.target.value)}
                />
              </label>
            </div>

            {selectedGlAcc && (
              <div style={{ background: '#f4f6fb', padding: '10px 14px', borderRadius: '6px', marginBottom: '12px' }}>
                <b style={{ fontSize: '16px', color: 'var(--ac)' }}>
                  {selectedGlAcc.code} - {selectedGlAcc.name}
                </b>
                <span style={{ marginLeft: '12px', color: 'var(--mu)', fontSize: '12px' }}>
                  Category: {selectedGlAcc.category} · Normal Balance:{' '}
                  {['ASSET', 'EXPENSE'].includes(selectedGlAcc.type) ? 'Debit' : 'Credit'} · Currency: {selectedGlAcc.currency}
                </span>
              </div>
            )}

            <table className="qdt">
              <thead>
                <tr>
                  <th style={{ width: '100px' }}>Date</th>
                  <th style={{ width: '120px' }}>Voucher #</th>
                  <th style={{ width: '130px' }}>Reference</th>
                  <th>Transaction Description</th>
                  <th style={{ width: '110px', textAlign: 'right' }}>Debit</th>
                  <th style={{ width: '110px', textAlign: 'right' }}>Credit</th>
                  <th style={{ width: '130px', textAlign: 'right' }}>Running Balance</th>
                </tr>
              </thead>
              <tbody>
                {glTransactions.length > 0 ? (
                  glTransactions.map(tx => (
                    <tr key={tx.id}>
                      <td>{fmtDate(tx.date)}</td>
                      <td><b>{tx.entryNumber}</b></td>
                      <td>{tx.reference || '-'}</td>
                      <td>{tx.description}</td>
                      <td style={{ textAlign: 'right' }}>{tx.debit > 0 ? fmt(tx.debit) : '-'}</td>
                      <td style={{ textAlign: 'right' }}>{tx.credit > 0 ? fmt(tx.credit) : '-'}</td>
                      <td style={{ textAlign: 'right', fontWeight: 700 }}>
                        {fmt(tx.running)}
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={7} style={{ textAlign: 'center', padding: '16px', color: 'var(--mu)' }}>
                      No transactions recorded for this account in the selected period.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 6. PROFIT & LOSS (INCOME STATEMENT) */}
      {activeTab === 'pl' && (
        <div className="doc pdoc">
          <div className="lh">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/logo.png" alt="Sourix Logo" />
            <b>Sourix Sourcing Private Limited</b>
          </div>

          <div className="cqa">
            <div className="qt" style={{ flexDirection: 'column', alignItems: 'center' }}>
              <div className="qt1">PROFIT &amp; LOSS STATEMENT (INCOME STATEMENT)</div>
              <div className="qt2">For the Period Ended: {fmtDate(statementDate)} &middot; Reporting Currency: PKR</div>
            </div>

            <div style={{ maxWidth: '780px', margin: '0 auto' }}>
              {/* REVENUE SECTION */}
              <div className="fs-row header">
                <span>Operating Revenue</span>
                <span>Amount</span>
              </div>
              {revenueAccounts.map(a => (
                <div key={a.id} className="fs-row">
                  <span>{a.code} - {a.name}</span>
                  <b>{fmt(a.amount)}</b>
                </div>
              ))}
              <div className="fs-row total">
                <span>TOTAL REVENUE</span>
                <b>{fmt(totalRevenue)}</b>
              </div>

              {/* COST OF SALES SECTION */}
              <div className="fs-row header" style={{ marginTop: '16px' }}>
                <span>Cost of Goods Sold (Direct Costs)</span>
                <span>Amount</span>
              </div>
              {cogsAccounts.map(a => (
                <div key={a.id} className="fs-row">
                  <span>{a.code} - {a.name}</span>
                  <span>{fmt(a.amount)}</span>
                </div>
              ))}
              <div className="fs-row total">
                <span>TOTAL COST OF GOODS SOLD</span>
                <b>{fmt(totalCogs)}</b>
              </div>

              {/* GROSS PROFIT */}
              <div className="fs-row total" style={{ background: '#eef1f8', marginTop: '10px' }}>
                <span style={{ fontSize: '15px' }}>GROSS PROFIT / (LOSS)</span>
                <b style={{ fontSize: '15px', color: grossProfit >= 0 ? 'var(--ok)' : 'var(--er)' }}>
                  {fmt(grossProfit)}
                </b>
              </div>

              {/* OPERATING EXPENSES SECTION */}
              <div className="fs-row header" style={{ marginTop: '16px' }}>
                <span>Operating &amp; Administrative Expenses</span>
                <span>Amount</span>
              </div>
              {opexAccounts.map(a => (
                <div key={a.id} className="fs-row">
                  <span>{a.code} - {a.name}</span>
                  <span>{fmt(a.amount)}</span>
                </div>
              ))}
              <div className="fs-row total">
                <span>TOTAL OPERATING EXPENSES</span>
                <b>{fmt(totalOpex)}</b>
              </div>

              {/* NET PROFIT */}
              <div
                className="fs-row total"
                style={{
                  background: netIncome >= 0 ? '#e3f4ea' : '#fbe3e0',
                  marginTop: '16px',
                  padding: '12px'
                }}
              >
                <span style={{ fontSize: '16px' }}>NET PROFIT / (NET LOSS)</span>
                <b style={{ fontSize: '18px', color: netIncome >= 0 ? 'var(--ok)' : 'var(--er)' }}>
                  {fmt(netIncome)}
                </b>
              </div>

              <div className="qsig" style={{ marginTop: '36px' }}>
                <div>
                  ___________________________________________<br />
                  <strong>Prepared By</strong><br />
                  <span style={{ fontSize: '10px', color: '#666' }}>Accounts &amp; Finance Department</span>
                </div>
                <div>
                  ___________________________________________<br />
                  <strong>Approved By</strong><br />
                  <span style={{ fontSize: '10px', color: '#666' }}>Chief Financial Officer / Director</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 7. BALANCE SHEET */}
      {activeTab === 'bs' && (
        <div className="doc pdoc">
          <div className="lh">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/logo.png" alt="Sourix Logo" />
            <b>Sourix Sourcing Private Limited</b>
          </div>

          <div className="cqa">
            <div className="qt" style={{ flexDirection: 'column', alignItems: 'center' }}>
              <div className="qt1">BALANCE SHEET (STATEMENT OF FINANCIAL POSITION)</div>
              <div className="qt2">As of: {statementDate} &middot; Reporting Currency: PKR</div>
            </div>

            <div style={{ maxWidth: '820px', margin: '0 auto' }}>
              {/* ASSETS */}
              <div className="fs-row header">
                <span>ASSETS</span>
                <span>AMOUNT</span>
              </div>
              <div style={{ padding: '4px 10px', fontWeight: 700, color: 'var(--ac)' }}>
                Current Assets
              </div>
              {currentAssets.map(a => (
                <div key={a.id} className="fs-row" style={{ paddingLeft: '24px' }}>
                  <span>{a.code} - {a.name}</span>
                  <span>{fmt(a.amount)}</span>
                </div>
              ))}

              <div style={{ padding: '4px 10px', fontWeight: 700, color: 'var(--ac)', marginTop: '8px' }}>
                Non-Current / Fixed Assets
              </div>
              {fixedAssets.map(a => (
                <div key={a.id} className="fs-row" style={{ paddingLeft: '24px' }}>
                  <span>{a.code} - {a.name}</span>
                  <span>{fmt(a.amount)}</span>
                </div>
              ))}

              <div className="fs-row total">
                <span>TOTAL ASSETS</span>
                <b>{fmt(totalAssets)}</b>
              </div>

              {/* LIABILITIES */}
              <div className="fs-row header" style={{ marginTop: '20px' }}>
                <span>LIABILITIES</span>
                <span>AMOUNT</span>
              </div>
              <div style={{ padding: '4px 10px', fontWeight: 700, color: 'var(--ac)' }}>
                Current Liabilities
              </div>
              {currentLiabilities.map(a => (
                <div key={a.id} className="fs-row" style={{ paddingLeft: '24px' }}>
                  <span>{a.code} - {a.name}</span>
                  <span>{fmt(a.amount)}</span>
                </div>
              ))}
              <div className="fs-row total">
                <span>TOTAL LIABILITIES</span>
                <b>{fmt(totalLiabilities)}</b>
              </div>

              {/* EQUITY */}
              <div className="fs-row header" style={{ marginTop: '20px' }}>
                <span>EQUITY &amp; CAPITAL</span>
                <span>AMOUNT</span>
              </div>
              {equityAccounts.map(a => (
                <div key={a.id} className="fs-row" style={{ paddingLeft: '24px' }}>
                  <span>{a.code} - {a.name}</span>
                  <span>{fmt(a.amount)}</span>
                </div>
              ))}
              <div className="fs-row" style={{ paddingLeft: '24px', background: 'rgba(197, 154, 46, 0.1)' }}>
                <span>Current Period Net Income / Retained Earnings</span>
                <b>{fmt(netIncome)}</b>
              </div>
              <div className="fs-row total">
                <span>TOTAL EQUITY</span>
                <b>{fmt(totalEquity)}</b>
              </div>

              {/* TOTAL LIABILITIES & EQUITY */}
              <div className="fs-row total" style={{ background: '#eef1f8', marginTop: '14px', fontSize: '15px' }}>
                <span>TOTAL LIABILITIES &amp; EQUITY</span>
                <b>{fmt(totalLiabAndEquity)}</b>
              </div>

              <div style={{ textAlign: 'right', marginTop: '8px', fontSize: '12px' }}>
                {Math.abs(totalAssets - totalLiabAndEquity) < 0.01 ? (
                  <span style={{ color: 'var(--ok)', fontWeight: 700 }}>
                    ✔ Balanced: Total Assets = Total Liabilities &amp; Equity
                  </span>
                ) : (
                  <span style={{ color: 'var(--er)', fontWeight: 700 }}>
                    ✕ Difference: {fmt(Math.abs(totalAssets - totalLiabAndEquity))}
                  </span>
                )}
              </div>

              <div className="qsig" style={{ marginTop: '36px' }}>
                <div>
                  ___________________________________________<br />
                  <strong>Prepared By</strong><br />
                  <span style={{ fontSize: '10px', color: '#666' }}>Accounts &amp; Finance Department</span>
                </div>
                <div>
                  ___________________________________________<br />
                  <strong>Approved By</strong><br />
                  <span style={{ fontSize: '10px', color: '#666' }}>Chief Financial Officer / Director</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}