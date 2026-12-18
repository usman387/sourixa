'use client';

import React, { useState } from 'react';
import { Buyer } from '@/lib/types';
import PrintLetterhead from './PrintLetterhead';

interface BuyersModuleProps {
  buyers: Buyer[];
  onSaveBuyer: (buyer: Partial<Buyer>) => void;
  modes: string[];
  onAddMode: (mode: string) => void;
  onRemoveMode: (index: number) => void;
}

const INCOTERMS = ['FOB', 'FCA', 'CFR', 'CIF', 'CPT', 'CIP', 'DAP', 'DAT', 'DDP', 'EXW', 'FAS'];
const CURRENCIES = ['USD', 'EUR', 'CNY', 'PKR'];
const BMODELS = ['Retailer', 'Agent', 'Buying Office', 'Wholesaler', 'Others'];
const BTYPES = ['Trading', 'Commission', 'Trading & Commission'];

export default function BuyersModule({ buyers, onSaveBuyer, modes, onAddMode, onRemoveMode }: BuyersModuleProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [newMode, setNewMode] = useState('');

  const [form, setForm] = useState<Partial<Buyer>>({
    name: '',
    brand: '',
    addr: '',
    city: '',
    country: '',
    cur: 'USD',
    bmodel: 'Retailer',
    btype: 'Trading',
    margin: 10,
    inco: 'FOB',
    ship: 'Sea',
    pterm: '',
    cons: '',
    consAddr: '',
    dport: '',
    bank: '',
    swift: '',
    acct: '',
    tol: 5
  });

  const handleEdit = (buyer: Buyer) => {
    setEditingId(buyer.id);
    setForm({ ...buyer });
    setIsOpen(true);
  };

  const handleCancel = () => {
    setEditingId(null);
    setForm({
      name: '',
      brand: '',
      addr: '',
      city: '',
      country: '',
      cur: 'USD',
      bmodel: 'Retailer',
      btype: 'Trading',
      margin: 10,
      inco: 'FOB',
      ship: 'Sea',
      pterm: '',
      cons: '',
      consAddr: '',
      dport: '',
      bank: '',
      swift: '',
      acct: '',
      tol: 5
    });
    setIsOpen(false);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name || !form.addr || !form.city || !form.country || !form.pterm) {
      alert('Please fill all mandatory fields (Name, Address, City, Country, Payment Term)');
      return;
    }
    onSaveBuyer({
      ...form,
      id: editingId || undefined
    });
    handleCancel();
  };

  return (
    <div>
      <PrintLetterhead title="Buyers (Customers) Directory" />
      <h2 className="np">Buyers (Customers)</h2>

      {/* Add / Edit Form Dropdown */}
      <details className="np" open={isOpen} onToggle={(e) => setIsOpen((e.target as HTMLDetailsElement).open)}>
        <summary>{editingId ? 'Edit Buyer' : '+ Add New Customer'}</summary>
        <form onSubmit={handleSubmit} style={{ marginTop: '10px' }}>
          <div className="g">
            <label>
              Buyer Company Name*
              <input
                type="text"
                value={form.name || ''}
                onChange={e => setForm({ ...form, name: e.target.value })}
                required
              />
            </label>
            <label>
              Brand / Short Name
              <input
                type="text"
                value={form.brand || ''}
                onChange={e => setForm({ ...form, brand: e.target.value })}
              />
            </label>
            <label>
              Registration Address*
              <input
                type="text"
                value={form.addr || ''}
                onChange={e => setForm({ ...form, addr: e.target.value })}
                required
              />
            </label>
            <label>
              City*
              <input
                type="text"
                value={form.city || ''}
                onChange={e => setForm({ ...form, city: e.target.value })}
                required
              />
            </label>
            <label>
              Country*
              <input
                type="text"
                value={form.country || ''}
                onChange={e => setForm({ ...form, country: e.target.value })}
                required
              />
            </label>
            <label>
              Buyer PO Currency
              <select
                value={form.cur || 'USD'}
                onChange={e => setForm({ ...form, cur: e.target.value })}
              >
                {CURRENCIES.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </label>
            <label>
              Buyer Business Model
              <select
                value={form.bmodel || 'Retailer'}
                onChange={e => setForm({ ...form, bmodel: e.target.value })}
              >
                {BMODELS.map(m => <option key={m} value={m}>{m}</option>)}
              </select>
            </label>
            <label>
              Business Type
              <select
                value={form.btype || 'Trading'}
                onChange={e => setForm({ ...form, btype: e.target.value })}
              >
                {BTYPES.map(t => <option key={t} value={t}>{t}</option>)}
              </select>
            </label>
            <label>
              Target Margin %
              <input
                type="number"
                value={form.margin !== undefined ? form.margin : 10}
                onChange={e => setForm({ ...form, margin: parseFloat(e.target.value) || 0 })}
              />
            </label>
            <label>
              Delivery Term (Incoterm)
              <select
                value={form.inco || 'FOB'}
                onChange={e => setForm({ ...form, inco: e.target.value })}
              >
                {INCOTERMS.map(i => <option key={i} value={i}>{i}</option>)}
              </select>
            </label>
            <label>
              Shipment Mode
              <select
                value={form.ship || modes[0]}
                onChange={e => setForm({ ...form, ship: e.target.value })}
              >
                {modes.map(m => <option key={m} value={m}>{m}</option>)}
              </select>
            </label>
            <label>
              Buyer Payment Term (e.g. TT 60 DAYS)*
              <input
                type="text"
                value={form.pterm || ''}
                onChange={e => setForm({ ...form, pterm: e.target.value })}
                required
              />
            </label>
            <label>
              Consignee Name
              <input
                type="text"
                value={form.cons || ''}
                onChange={e => setForm({ ...form, cons: e.target.value })}
              />
            </label>
            <label>
              Consignee Address
              <input
                type="text"
                value={form.consAddr || ''}
                onChange={e => setForm({ ...form, consAddr: e.target.value })}
              />
            </label>
            <label>
              Final Destination / Port
              <input
                type="text"
                value={form.dport || ''}
                onChange={e => setForm({ ...form, dport: e.target.value })}
              />
            </label>
            <label>
              Buyer Bank Name
              <input
                type="text"
                value={form.bank || ''}
                onChange={e => setForm({ ...form, bank: e.target.value })}
              />
            </label>
            <label>
              Bank SWIFT
              <input
                type="text"
                value={form.swift || ''}
                onChange={e => setForm({ ...form, swift: e.target.value })}
              />
            </label>
            <label>
              Account No / IBAN
              <input
                type="text"
                value={form.acct || ''}
                onChange={e => setForm({ ...form, acct: e.target.value })}
              />
            </label>
            <label>
              Shipment Tolerance +/- %
              <input
                type="number"
                value={form.tol !== undefined ? form.tol : 5}
                onChange={e => setForm({ ...form, tol: parseFloat(e.target.value) || 0 })}
              />
            </label>
          </div>

          <div style={{ marginTop: '10px' }}>
            <button type="submit" className="s">
              {editingId ? 'Update Customer' : 'Save Customer'}
            </button>
            {editingId && (
              <button type="button" className="l" onClick={handleCancel}>
                Cancel
              </button>
            )}
          </div>
        </form>
      </details>

      {/* Saved Buyers Table */}
      <h3 className="np">Saved Buyers</h3>
      <div className="tw">
        <table>
          <thead>
            <tr>
              <th>Buyer Company</th>
              <th>Brand</th>
              <th>Country</th>
              <th>Currency</th>
              <th>Type</th>
              <th>Incoterm / Mode</th>
              <th>Payment Term</th>
              <th className="np actions-col">Actions</th>
            </tr>
          </thead>
          <tbody>
            {buyers.map(b => (
              <tr key={b.id}>
                <td><b>{b.name}</b></td>
                <td>{b.brand || '-'}</td>
                <td>{b.country}</td>
                <td>{b.cur}</td>
                <td>{b.btype}</td>
                <td>{b.inco} / {b.ship}</td>
                <td>{b.pterm}</td>
                <td className="np actions-col">
                  <a className="lk" onClick={() => handleEdit(b)}>
                    Edit
                  </a>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Shipment Modes Management */}
      <h3 className="np">Shipment Modes</h3>
      <div className="doc np" style={{ padding: '12px' }}>
        <div>
          {modes.map((m, idx) => (
            <span key={m} className="p" style={{ marginRight: '6px', marginBottom: '6px' }}>
              {m}{' '}
              <a
                className="lk"
                onClick={() => onRemoveMode(idx)}
                style={{ color: 'var(--er)', marginLeft: '4px', textDecoration: 'none' }}
              >
                ✕
              </a>
            </span>
          ))}
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', maxWidth: '420px', marginTop: '10px' }}>
          <input
            placeholder="Add new shipment mode"
            value={newMode}
            onChange={e => setNewMode(e.target.value)}
            style={{ flex: 1, height: '36px', padding: '0 10px', margin: 0 }}
          />
          <button
            type="button"
            style={{ height: '36px', padding: '0 16px', whiteSpace: 'nowrap', flexShrink: 0 }}
            onClick={() => {
              if (newMode.trim()) {
                onAddMode(newMode.trim());
                setNewMode('');
              }
            }}
          >
            + Add Mode
          </button>
        </div>
      </div>
    </div>
  );
}