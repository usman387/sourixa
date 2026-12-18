'use client';

import React, { useState } from 'react';
import { Factory } from '@/lib/types';
import PrintLetterhead from './PrintLetterhead';

interface FactoriesModuleProps {
  factories: Factory[];
  onSaveFactory: (factory: Partial<Factory>) => void;
  modes: string[];
}

const PAYMENT_TERMS = [
  'L/C at Sight',
  'L/C 30 Days',
  'L/C 60 Days',
  'L/C 90 Days',
  'L/C 120 Days After Sight',
  'TT / Open Invoice',
  'TT / Open Invoice 14 Days',
  'TT / Open Invoice 30 Days',
  'TT 7 Days',
  'CAD',
  'CAD or D/A 30 Days',
  'CAD or D/A 45 Days'
];

const SHIP_TERMS = ['FOB', 'FCA', 'CFR', 'CPT', 'CIF', 'CNF', 'EXW'];
const DESIGNATIONS = [
  'CEO',
  'Merchandiser',
  'Manager',
  'Director',
  'General Manager',
  'Production Follow-Up',
  'Sample Manager',
  'Marketing Manager'
];
const CURRENCIES = ['USD', 'EUR', 'PKR', 'HKD'];

export default function FactoriesModule({ factories, onSaveFactory, modes }: FactoriesModuleProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [isOpen, setIsOpen] = useState(false);

  const [form, setForm] = useState<Partial<Factory>>({
    name: '',
    addr: '',
    city: '',
    country: 'Pakistan',
    cname: '',
    email: '',
    benef: '',
    bank: '',
    acct: '',
    swift: '',
    cur: 'USD',
    pterm: 'L/C 90 Days',
    ship: 'By Sea',
    inco: 'FOB',
    tel: '',
    desig: 'Director',
    phone: '',
    iban: '',
    baddr: '',
    rex: '',
    buyer: ''
  });

  const handleEdit = (factory: Factory) => {
    setEditingId(factory.id);
    setForm({ ...factory });
    setIsOpen(true);
  };

  const handleCancel = () => {
    setEditingId(null);
    setForm({
      name: '',
      addr: '',
      city: '',
      country: 'Pakistan',
      cname: '',
      email: '',
      benef: '',
      bank: '',
      acct: '',
      swift: '',
      cur: 'USD',
      pterm: 'L/C 90 Days',
      ship: 'By Sea',
      inco: 'FOB',
      tel: '',
      desig: 'Director',
      phone: '',
      iban: '',
      baddr: '',
      rex: '',
      buyer: ''
    });
    setIsOpen(false);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name || !form.addr || !form.city || !form.cname || !form.benef || !form.acct || !form.pterm) {
      alert('Please fill all mandatory fields (Factory Name, Address, City, Contact Person, Beneficiary, Account No, Payment Term)');
      return;
    }
    onSaveFactory({
      ...form,
      id: editingId || undefined
    });
    handleCancel();
  };

  return (
    <div>
      <PrintLetterhead title="Factories (Suppliers) Directory" />
      <h2 className="np">Factories (Suppliers)</h2>

      {/* Add / Edit Form */}
      <details className="np" open={isOpen} onToggle={(e) => setIsOpen((e.target as HTMLDetailsElement).open)}>
        <summary>{editingId ? 'Edit Factory' : '+ Add New Factory'}</summary>
        <form onSubmit={handleSubmit} style={{ marginTop: '10px' }}>
          <div className="g">
            <label>
              Factory Name*
              <input
                type="text"
                value={form.name || ''}
                onChange={e => setForm({ ...form, name: e.target.value })}
                required
              />
            </label>
            <label>
              Address*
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
                value={form.country || 'Pakistan'}
                onChange={e => setForm({ ...form, country: e.target.value })}
                required
              />
            </label>
            <label>
              Contact Person*
              <input
                type="text"
                value={form.cname || ''}
                onChange={e => setForm({ ...form, cname: e.target.value })}
                required
              />
            </label>
            <label>
              Designation
              <select
                value={form.desig || 'Director'}
                onChange={e => setForm({ ...form, desig: e.target.value })}
              >
                {DESIGNATIONS.map(d => <option key={d} value={d}>{d}</option>)}
              </select>
            </label>
            <label>
              Email
              <input
                type="email"
                value={form.email || ''}
                onChange={e => setForm({ ...form, email: e.target.value })}
              />
            </label>
            <label>
              Telephone / Mobile
              <input
                type="text"
                value={form.phone || form.tel || ''}
                onChange={e => setForm({ ...form, phone: e.target.value, tel: e.target.value })}
              />
            </label>
            <label>
              Beneficiary Name*
              <input
                type="text"
                value={form.benef || ''}
                onChange={e => setForm({ ...form, benef: e.target.value })}
                required
              />
            </label>
            <label>
              Bank Name
              <input
                type="text"
                value={form.bank || ''}
                onChange={e => setForm({ ...form, bank: e.target.value })}
              />
            </label>
            <label>
              Account No / IBAN*
              <input
                type="text"
                value={form.acct || ''}
                onChange={e => setForm({ ...form, acct: e.target.value })}
                required
              />
            </label>
            <label>
              SWIFT / BIC Code
              <input
                type="text"
                value={form.swift || ''}
                onChange={e => setForm({ ...form, swift: e.target.value })}
              />
            </label>
            <label>
              Currency*
              <select
                value={form.cur || 'USD'}
                onChange={e => setForm({ ...form, cur: e.target.value })}
              >
                {CURRENCIES.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </label>
            <label>
              Factory Payment Term*
              <select
                value={form.pterm || 'L/C 90 Days'}
                onChange={e => setForm({ ...form, pterm: e.target.value })}
              >
                {PAYMENT_TERMS.map(p => <option key={p} value={p}>{p}</option>)}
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
              Shipment Term (Incoterm)
              <select
                value={form.inco || 'FOB'}
                onChange={e => setForm({ ...form, inco: e.target.value })}
              >
                {SHIP_TERMS.map(i => <option key={i} value={i}>{i}</option>)}
              </select>
            </label>
            <label>
              Bank Address
              <input
                type="text"
                value={form.baddr || ''}
                onChange={e => setForm({ ...form, baddr: e.target.value })}
              />
            </label>
            <label>
              REX # (Optional)
              <input
                type="text"
                value={form.rex || ''}
                onChange={e => setForm({ ...form, rex: e.target.value })}
              />
            </label>
          </div>

          <div style={{ marginTop: '10px' }}>
            <button type="submit" className="s">
              {editingId ? 'Update Factory' : 'Save Factory'}
            </button>
            {editingId && (
              <button type="button" className="l" onClick={handleCancel}>
                Cancel
              </button>
            )}
          </div>
        </form>
      </details>

      {/* Saved Factories Table */}
      <h3 className="np">Saved Factories</h3>
      <div className="tw">
        <table>
          <thead>
            <tr>
              <th>Factory Name</th>
              <th>City</th>
              <th>Contact Person</th>
              <th>Bank</th>
              <th>Currency</th>
              <th>Payment Term</th>
              <th>Ship Mode</th>
              <th>Incoterm</th>
              <th className="np actions-col">Actions</th>
            </tr>
          </thead>
          <tbody>
            {factories.map(f => (
              <tr key={f.id}>
                <td><b>{f.name}</b></td>
                <td>{f.city}</td>
                <td>{f.cname} ({f.desig || 'Contact'})</td>
                <td>{f.bank || '-'}</td>
                <td>{f.cur}</td>
                <td>{f.pterm}</td>
                <td>{f.ship}</td>
                <td>{f.inco}</td>
                <td className="np actions-col">
                  <a className="lk" onClick={() => handleEdit(f)}>
                    Edit
                  </a>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}