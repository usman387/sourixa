'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Sidebar from '@/components/Sidebar';
import Header from '@/components/Header';
import Toast from '@/components/Toast';

import Dashboard from '@/components/Dashboard';
import BuyersModule from '@/components/BuyersModule';
import FactoriesModule from '@/components/FactoriesModule';
import PurchaseOrdersModule from '@/components/PurchaseOrdersModule';
import ProformaInvoiceModule from '@/components/ProformaInvoiceModule';
import CommercialInvoiceModule from '@/components/CommercialInvoiceModule';
import PackingListModule from '@/components/PackingListModule';
import TimeActionModule from '@/components/TimeActionModule';
import QAInspectionModule from '@/components/QAInspectionModule';
import CostSheetModule from '@/components/CostSheetModule';
import AccountsModule from '@/components/AccountsModule';
import HRModule from '@/components/HRModule';
import ReportsModule from '@/components/ReportsModule';
import UserRoleManagement from '@/components/UserRoleManagement';

import {
  Buyer,
  Factory,
  PurchaseOrder,
  CostSheet,
  Employee,
  LeaveRequest,
  QAInspection,
  ProformaInvoice,
  CommercialInvoice,
  PackingListStore,
  Account,
  JournalEntry,
  PaymentReceipt,
  User,
  Role,
  SalarySlipData
} from '@/lib/types';

import {
  INITIAL_BUYERS,
  INITIAL_FACTORIES,
  INITIAL_POS,
  INITIAL_EMPLOYEES,
  INITIAL_LEAVES,
  INITIAL_COST_SHEETS,
  INITIAL_ACCOUNTS,
  INITIAL_JOURNAL_ENTRIES,
  INITIAL_USERS,
  DEFAULT_TC
} from '@/lib/initialData';

import { DEFAULT_ROLES } from '@/lib/rbac';

export default function ERPApp() {
  const router = useRouter();

  // Authentication State
  const [currentUser, setCurrentUser] = useState<User | null>(null);

  // Active Navigation Tab
  const [currentTab, setCurrentTab] = useState<string>('d');
  const [selectedPO, setSelectedPO] = useState<string>('PO-2026-001');

  // Global Toast
  const [toastMessage, setToastMessage] = useState('');
  const [toastVisible, setToastVisible] = useState(false);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setToastVisible(true);
    setTimeout(() => setToastVisible(false), 3000);
  };

  // ERP Datasets
  const [buyers, setBuyers] = useState<Buyer[]>(INITIAL_BUYERS);
  const [factories, setFactories] = useState<Factory[]>(INITIAL_FACTORIES);
  const [pos, setPos] = useState<PurchaseOrder[]>(INITIAL_POS);
  const [costSheets, setCostSheets] = useState<CostSheet[]>(INITIAL_COST_SHEETS);
  const [employees, setEmployees] = useState<Employee[]>(INITIAL_EMPLOYEES);
  const [leaves, setLeaves] = useState<LeaveRequest[]>(INITIAL_LEAVES);
  const [accounts, setAccounts] = useState<Account[]>(INITIAL_ACCOUNTS);
  const [journalEntries, setJournalEntries] = useState<JournalEntry[]>(INITIAL_JOURNAL_ENTRIES);
  const [payments, setPayments] = useState<PaymentReceipt[]>([]);
  const [roles, setRoles] = useState<Role[]>(DEFAULT_ROLES);
  const [users, setUsers] = useState<User[]>(INITIAL_USERS);

  // Aux stores
  const [modes, setModes] = useState<string[]>(['Sea', 'Air', 'Air Prepaid', 'Air Collect', 'Air/Sea']);
  const [tcTemplate, setTcTemplate] = useState<string>(DEFAULT_TC);
  const [taMap, setTaMap] = useState<Record<string, Record<number, string>>>({});
  const [piMap, setPiMap] = useState<Record<string, ProformaInvoice>>({});
  const [ciMap, setCiMap] = useState<Record<string, CommercialInvoice>>({});
  const [packingMap, setPackingMap] = useState<Record<string, PackingListStore>>({});
  const [salarySlips, setSalarySlips] = useState<Record<string, SalarySlipData>>({});
  const [inspections, setInspections] = useState<QAInspection[]>([
    {
      no: 'INS-0001',
      t: 'Final',
      po: 'PO-2026-001',
      d: '2026-10-15',
      by: 'Omar Farooq',
      dg: 'QA Manager',
      se: 'SS27',
      fa: 'Noor Leather Garments (PVT) Ltd., Karachi',
      st: 'CH-1021',
      bu: 'Chubbies, Inc.',
      oq: 716,
      lot: 716,
      lv: 'II',
      am: 2.5,
      an: 4.0,
      pc: 80,
      cof: 60,
      ccx: 8,
      mj: 1,
      mn: 2,
      res: 'Accepted',
      cols: ['Navy', 'Sand'],
      rem: 'AQL sampling passed within limits. Cartons packed nicely.'
    }
  ]);

  // Load Initial Session & Data from local storage or APIs
  useEffect(() => {
    // 1. Session check
    const savedUserStr = localStorage.getItem('sourix_current_user');
    if (savedUserStr) {
      try {
        const u = JSON.parse(savedUserStr);
        setCurrentUser(u);
      } catch (e) {}
    } else {
      // Default to admin user for immediate seamless experience
      const adminRole = DEFAULT_ROLES.find(r => r.name === 'Admin') || DEFAULT_ROLES[0];
      const defaultAdmin: User = {
        id: 'u-admin',
        email: 'admin@sourix.com',
        name: 'Administrator',
        roleId: 'role-admin',
        role: adminRole,
        isActive: true
      };
      setCurrentUser(defaultAdmin);
      localStorage.setItem('sourix_current_user', JSON.stringify(defaultAdmin));
    }

    // 2. Load Local Storage cached state if exists
    const cachedState = localStorage.getItem('sourix_erp_v1');
    if (cachedState) {
      try {
        const parsed = JSON.parse(cachedState);
        if (parsed.b) setBuyers(parsed.b);
        if (parsed.f) setFactories(parsed.f);
        if (parsed.p) setPos(parsed.p);
        if (parsed.emp) setEmployees(parsed.emp);
        if (parsed.lv) setLeaves(parsed.lv);
        if (parsed.cs) setCostSheets(parsed.cs);
        if (parsed.ta) setTaMap(parsed.ta);
        if (parsed.pi) setPiMap(parsed.pi);
        if (parsed.ci) setCiMap(parsed.ci);
        if (parsed.pk) setPackingMap(parsed.pk);
        if (parsed.sl) setSalarySlips(parsed.sl);
        if (parsed.ins) setInspections(parsed.ins);
        if (parsed.modes) setModes(parsed.modes);
        if (parsed.tc) setTcTemplate(parsed.tc);
      } catch (e) {}
    }

    // 3. Try fetching live data from APIs
    fetch('/api/buyers')
      .then(r => r.json())
      .then(d => d.success && d.buyers?.length && setBuyers(d.buyers))
      .catch(() => {});

    fetch('/api/factories')
      .then(r => r.json())
      .then(d => d.success && d.factories?.length && setFactories(d.factories))
      .catch(() => {});

    fetch('/api/purchase-orders')
      .then(r => r.json())
      .then(d => d.success && d.pos?.length && setPos(d.pos))
      .catch(() => {});

    fetch('/api/accounts/chart')
      .then(r => r.json())
      .then(d => d.success && d.accounts?.length && setAccounts(d.accounts))
      .catch(() => {});

    fetch('/api/accounts/journal')
      .then(r => r.json())
      .then(d => d.success && d.entries?.length && setJournalEntries(d.entries))
      .catch(() => {});

    fetch('/api/roles')
      .then(r => r.json())
      .then(d => d.success && d.roles?.length && setRoles(d.roles))
      .catch(() => {});

    fetch('/api/users')
      .then(r => r.json())
      .then(d => d.success && d.users?.length && setUsers(d.users))
      .catch(() => {});
  }, []);

  // Save changes locally and to backend
  const persistLocally = (overrides: Record<string, any> = {}) => {
    const payload = {
      b: overrides.buyers || buyers,
      f: overrides.factories || factories,
      p: overrides.pos || pos,
      emp: overrides.employees || employees,
      lv: overrides.leaves || leaves,
      cs: overrides.costSheets || costSheets,
      ta: overrides.taMap || taMap,
      pi: overrides.piMap || piMap,
      ci: overrides.ciMap || ciMap,
      pk: overrides.packingMap || packingMap,
      sl: overrides.salarySlips || salarySlips,
      ins: overrides.inspections || inspections,
      modes: overrides.modes || modes,
      tc: overrides.tcTemplate || tcTemplate
    };
    try {
      localStorage.setItem('sourix_erp_v1', JSON.stringify(payload));
    } catch (e) {}
  };

  // Logout Handler
  const handleLogout = async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
    } catch (e) {}
    localStorage.removeItem('sourix_current_user');
    setCurrentUser(null);
    router.push('/login');
  };

  // Buyer Handlers
  const handleSaveBuyer = async (buyerData: Partial<Buyer>) => {
    const id = buyerData.id || `b${Date.now()}`;
    const updatedBuyer = { ...buyerData, id } as Buyer;
    const exists = buyers.some(b => b.id === id);
    const updatedBuyers = exists
      ? buyers.map(b => (b.id === id ? updatedBuyer : b))
      : [...buyers, updatedBuyer];

    setBuyers(updatedBuyers);
    persistLocally({ buyers: updatedBuyers });
    showToast('Customer saved successfully');

    try {
      await fetch('/api/buyers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updatedBuyer)
      });
    } catch (e) {}
  };

  // Factory Handlers
  const handleSaveFactory = async (factoryData: Partial<Factory>) => {
    const id = factoryData.id || `f${Date.now()}`;
    const updatedFactory = { ...factoryData, id } as Factory;
    const exists = factories.some(f => f.id === id);
    const updatedFactories = exists
      ? factories.map(f => (f.id === id ? updatedFactory : f))
      : [...factories, updatedFactory];

    setFactories(updatedFactories);
    persistLocally({ factories: updatedFactories });
    showToast('Factory supplier saved successfully');

    try {
      await fetch('/api/factories', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updatedFactory)
      });
    } catch (e) {}
  };

  // PO Handlers
  const handleSavePO = async (poData: Partial<PurchaseOrder>) => {
    const updatedPO = poData as PurchaseOrder;
    const exists = pos.some(p => p.no === poData.no);
    const updatedPOs = exists
      ? pos.map(p => (p.no === poData.no ? updatedPO : p))
      : [...pos, updatedPO];

    setPos(updatedPOs);
    setSelectedPO(updatedPO.no);
    persistLocally({ pos: updatedPOs });
    showToast(`Purchase order ${updatedPO.no} saved`);

    try {
      await fetch('/api/purchase-orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updatedPO)
      });
    } catch (e) {}
  };

  const handleDeletePO = async (poNo: string) => {
    const updatedPOs = pos.filter(p => p.no !== poNo);
    setPos(updatedPOs);
    if (selectedPO === poNo && updatedPOs.length > 0) {
      setSelectedPO(updatedPOs[0].no);
    }
    persistLocally({ pos: updatedPOs });
    showToast(`Purchase order ${poNo} removed`);

    try {
      await fetch(`/api/purchase-orders?no=${poNo}`, { method: 'DELETE' });
    } catch (e) {}
  };

  // Proforma Invoice Handlers
  const handleSavePI = (poNo: string, pi: ProformaInvoice) => {
    const updated = { ...piMap, [poNo]: pi };
    setPiMap(updated);
    persistLocally({ piMap: updated });
    showToast('Proforma Invoice saved');
  };

  const handleDeletePI = (poNo: string) => {
    const updated = { ...piMap };
    delete updated[poNo];
    setPiMap(updated);
    persistLocally({ piMap: updated });
    showToast('Proforma Invoice deleted');
  };

 // Commercial Invoice Handlers
  const handleSaveCI = async (poNo: string, ci: CommercialInvoice) => {
    const updated = { ...ciMap, [poNo]: ci };
    setCiMap(updated);

    let updatedPOs = pos;
    let changedPO: PurchaseOrder | undefined;
    if (ci.asd && ci.asd.trim() !== '') {
      updatedPOs = pos.map(p => {
        if (p.no === poNo) {
          const nextPO: PurchaseOrder = { ...p, status: 'Shipped', shipd: ci.asd };
          changedPO = nextPO;
          return nextPO;
        }
        return p;
      });
      if (changedPO) {
        setPos(updatedPOs);
      }
    }

    persistLocally({ ciMap: updated, pos: updatedPOs });
    showToast(changedPO ? `Commercial Invoice saved & PO ${poNo} marked Shipped` : 'Commercial Invoice saved');

    if (changedPO) {
      try {
        await fetch('/api/purchase-orders', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(changedPO)
        });
      } catch (e) {}
    }
  };

  const handleDeleteCI = (poNo: string) => {
    const updated = { ...ciMap };
    delete updated[poNo];
    setCiMap(updated);
    persistLocally({ ciMap: updated });
    showToast('Commercial Invoice deleted');
  };

  // Packing List Handlers
  const handleSavePacking = (poNo: string, store: PackingListStore) => {
    const updated = { ...packingMap, [poNo]: store };
    setPackingMap(updated);
    persistLocally({ packingMap: updated });
    showToast('Packing list saved');
  };

  // T&A Milestone Actual Dates
  const handleUpdateActualDate = (poNo: string, milestoneIndex: number, dateStr: string) => {
    const updatedPOMap = { ...(taMap[poNo] || {}), [milestoneIndex]: dateStr };
    const updated = { ...taMap, [poNo]: updatedPOMap };
    setTaMap(updated);
    persistLocally({ taMap: updated });
    showToast('Milestone date updated');
  };

// QA Inspection Handlers
  const handleSaveInspection = async (inspection: QAInspection) => {
    const existsIdx = inspections.findIndex(i => i.no === inspection.no);
    let updated: QAInspection[];
    if (existsIdx >= 0) {
      updated = [...inspections];
      updated[existsIdx] = inspection;
    } else {
      updated = [...inspections, inspection];
    }
    setInspections(updated);

    let updatedPOs = pos;
    let changedPO: PurchaseOrder | undefined;
    if (inspection.res === 'Accepted' && inspection.po) {
      updatedPOs = pos.map(p => {
        if (p.no === inspection.po && p.status !== 'Shipped') {
          const nextPO: PurchaseOrder = { ...p, status: 'Closed' };
          changedPO = nextPO;
          return nextPO;
        }
        return p;
      });
      if (changedPO) {
        setPos(updatedPOs);
      }
    }

    persistLocally({ inspections: updated, pos: updatedPOs });
    showToast(changedPO ? `Inspection saved & PO ${inspection.po} marked Closed` : 'Inspection report saved');

    if (changedPO) {
      try {
        await fetch('/api/purchase-orders', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(changedPO)
        });
      } catch (e) {}
    }
  };

  const handleDeleteInspection = (index: number) => {
    const updated = inspections.filter((_, i) => i !== index);
    setInspections(updated);
    persistLocally({ inspections: updated });
    showToast('Inspection report removed');
  };

  // Cost Sheet Handlers
  const handleSaveCostSheet = async (cs: CostSheet) => {
    const exists = costSheets.some(c => c.id === cs.id || c.ref === cs.ref);
    const updated = exists
      ? costSheets.map(c => (c.id === cs.id || c.ref === cs.ref ? cs : c))
      : [...costSheets, cs];

    setCostSheets(updated);
    persistLocally({ costSheets: updated });
    showToast(`Cost sheet ${cs.ref} saved`);

    try {
      await fetch('/api/cost-sheets', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(cs)
      });
    } catch (e) {}
  };

  const handleDeleteCostSheet = async (id: string) => {
    const updated = costSheets.filter(c => c.id !== id);
    setCostSheets(updated);
    persistLocally({ costSheets: updated });
    showToast('Cost sheet removed');

    try {
      await fetch(`/api/cost-sheets?id=${id}`, { method: 'DELETE' });
    } catch (e) {}
  };

  // Accounts Handlers
  const handleSaveAccount = async (accountData: Partial<Account>) => {
    const id = accountData.id || `acc-${Date.now()}`;
    const newAcc = { ...accountData, id } as Account;
    const exists = accounts.some(a => a.id === id || a.code === accountData.code);
    const updated = exists
      ? accounts.map(a => (a.id === id || a.code === accountData.code ? newAcc : a))
      : [...accounts, newAcc];

    setAccounts(updated);
    showToast(`Account ${newAcc.code} - ${newAcc.name} saved`);

    try {
      await fetch('/api/accounts/chart', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newAcc)
      });
    } catch (e) {}
  };

  const handleSaveJournalEntry = async (entryData: Partial<JournalEntry>) => {
    const id = entryData.id || `jv-${Date.now()}`;
    const newEntry = { ...entryData, id } as JournalEntry;
    const updated = [newEntry, ...journalEntries];
    setJournalEntries(updated);
    showToast(`Journal voucher ${newEntry.entryNumber} posted`);

    try {
      await fetch('/api/accounts/journal', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newEntry)
      });
    } catch (e) {}
  };

  const handleSavePayment = async (payData: Partial<PaymentReceipt>) => {
    const id = payData.id || `pay-${Date.now()}`;
    const newPay = { ...payData, id } as PaymentReceipt;
    const updated = [newPay, ...payments];
    setPayments(updated);
    showToast(`Payment voucher ${newPay.voucherNo} recorded`);

    try {
      await fetch('/api/accounts/payments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newPay)
      });
    } catch (e) {}
  };

  // HR Handlers
  const handleSaveEmployee = async (empData: Partial<Employee>) => {
    const id = empData.id || `emp${Date.now()}`;
    const newEmp = { ...empData, id } as Employee;
    const exists = employees.some(e => e.id === id);
    const updated = exists
      ? employees.map(e => (e.id === id ? newEmp : e))
      : [...employees, newEmp];

    setEmployees(updated);
    persistLocally({ employees: updated });
    showToast(`Employee ${newEmp.n} saved`);

    try {
      await fetch('/api/hr/employees', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newEmp)
      });
    } catch (e) {}
  };

  const handleDeleteEmployee = async (index: number) => {
    const emp = employees[index];
    const updated = employees.filter((_, i) => i !== index);
    setEmployees(updated);
    persistLocally({ employees: updated });
    showToast('Employee removed');

    if (emp?.id) {
      try {
        await fetch(`/api/hr/employees?id=${emp.id}`, { method: 'DELETE' });
      } catch (e) {}
    }
  };

  const handleSaveLeave = async (leaveData: Partial<LeaveRequest>) => {
    const id = leaveData.id || `lv${Date.now()}`;
    const newLeave = { ...leaveData, id } as LeaveRequest;
    const updated = [...leaves, newLeave];
    setLeaves(updated);
    persistLocally({ leaves: updated });
    showToast('Leave request submitted');

    try {
      await fetch('/api/hr/leaves', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newLeave)
      });
    } catch (e) {}
  };

  const handleUpdateLeaveStatus = async (index: number, status: 'Approved' | 'Rejected') => {
    const updated = [...leaves];
    updated[index].st = status;
    setLeaves(updated);
    persistLocally({ leaves: updated });
    showToast(`Leave status changed to ${status}`);

    try {
      await fetch('/api/hr/leaves', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updated[index])
      });
    } catch (e) {}
  };

  const handleDeleteLeave = async (index: number) => {
    const l = leaves[index];
    const updated = leaves.filter((_, i) => i !== index);
    setLeaves(updated);
    persistLocally({ leaves: updated });
    showToast('Leave request removed');

    if (l?.id) {
      try {
        await fetch(`/api/hr/leaves?id=${l.id}`, { method: 'DELETE' });
      } catch (e) {}
    }
  };

  const handleUpdateSlip = (key: string, field: 'al' | 'de', val: number) => {
    const updated = {
      ...salarySlips,
      [key]: {
        ...(salarySlips[key] || { al: 0, de: 0 }),
        [field]: val
      }
    };
    setSalarySlips(updated);
    persistLocally({ salarySlips: updated });
  };

  // User & Role Access Handlers
  const handleSaveUser = async (userData: Partial<User> & { password?: string }) => {
    const id = userData.id || `u-${Date.now()}`;
    const roleObj = roles.find(r => r.id === userData.roleId);
    const empObj = employees.find(e => e.id === userData.employeeId);

    const newUser: User = {
      id,
      email: userData.email || '',
      name: userData.name || '',
      roleId: userData.roleId || 'role-merchandiser',
      role: roleObj,
      employeeId: userData.employeeId,
      employeeName: empObj?.n,
      isActive: userData.isActive !== undefined ? userData.isActive : true
    };

    const exists = users.some(u => u.id === id);
    const updatedUsers = exists
      ? users.map(u => (u.id === id ? newUser : u))
      : [...users, newUser];

    setUsers(updatedUsers);
    showToast(`User ${newUser.name} saved`);

    // If current user is updated, refresh state
    if (currentUser?.id === id) {
      setCurrentUser(newUser);
      localStorage.setItem('sourix_current_user', JSON.stringify(newUser));
    }

    try {
      await fetch('/api/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(userData)
      });
    } catch (e) {}
  };

  const handleSaveRole = async (roleData: Partial<Role>) => {
    const id = roleData.id || `role-${Date.now()}`;
    const newRole: Role = {
      id,
      name: roleData.name || 'Custom Role',
      description: roleData.description,
      permissions: roleData.permissions || []
    };

    const exists = roles.some(r => r.id === id);
    const updatedRoles = exists
      ? roles.map(r => (r.id === id ? newRole : r))
      : [...roles, newRole];

    setRoles(updatedRoles);
    showToast(`Role ${newRole.name} permissions saved`);

    try {
      await fetch('/api/roles', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newRole)
      });
    } catch (e) {}
  };

  return (
    <div className="app">
      {/* Sidebar Navigation */}
      <Sidebar
        currentTab={currentTab}
        onTabChange={(tabKey) => {
          setCurrentTab(tabKey);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        user={currentUser}
      />

      {/* Main Content Area */}
      <main id="main">
        <Header user={currentUser} onLogout={handleLogout} />

        {/* 1. Dashboard */}
        {currentTab === 'd' && (
          <Dashboard
            pos={pos}
            buyers={buyers}
            factories={factories}
            taMap={taMap}
            onOpenPO={(poNo) => {
              setSelectedPO(poNo);
              setCurrentTab('po');
            }}
          />
        )}

        {/* 2. Buyers */}
        {currentTab === 'b' && (
          <BuyersModule
            buyers={buyers}
            onSaveBuyer={handleSaveBuyer}
            modes={modes}
            onAddMode={(m) => setModes(prev => [...prev, m])}
            onRemoveMode={(idx) => setModes(prev => prev.filter((_, i) => i !== idx))}
          />
        )}

        {/* 3. Factories */}
        {currentTab === 'f' && (
          <FactoriesModule
            factories={factories}
            onSaveFactory={handleSaveFactory}
            modes={modes}
          />
        )}

        {/* 4. Purchase Orders */}
        {currentTab === 'po' && (
          <PurchaseOrdersModule
            pos={pos}
            buyers={buyers}
            factories={factories}
            selectedPO={selectedPO}
            onSelectPO={setSelectedPO}
            onSavePO={handleSavePO}
            onDeletePO={handleDeletePO}
            tcTemplate={tcTemplate}
            onUpdateTC={setTcTemplate}
            fabrics={{}}
          />
        )}

        {/* 5. Proforma Invoice */}
        {currentTab === 'pi' && (
          <ProformaInvoiceModule
            pos={pos}
            buyers={buyers}
            selectedPO={selectedPO}
            onSelectPO={setSelectedPO}
            piMap={piMap}
            onSavePI={handleSavePI}
            onDeletePI={handleDeletePI}
          />
        )}

        {/* 6. Cost Sheet */}
        {currentTab === 'cs' && (
          <CostSheetModule
            pos={pos}
            buyers={buyers}
            factories={factories}
            costSheets={costSheets}
            onSaveCostSheet={handleSaveCostSheet}
            onDeleteCostSheet={handleDeleteCostSheet}
          />
        )}

        {/* 7. Time & Action */}
        {currentTab === 'ta' && (
          <TimeActionModule
            pos={pos}
            buyers={buyers}
            factories={factories}
            selectedPO={selectedPO}
            onSelectPO={setSelectedPO}
            taMap={taMap}
            onUpdateActualDate={handleUpdateActualDate}
          />
        )}

        {/* 8. QA Inspection */}
        {currentTab === 'qa' && (
          <QAInspectionModule
            pos={pos}
            buyers={buyers}
            factories={factories}
            employees={employees}
            selectedPO={selectedPO}
            onSelectPO={setSelectedPO}
            inspections={inspections}
            onSaveInspection={handleSaveInspection}
            onDeleteInspection={handleDeleteInspection}
          />
        )}

        {/* 9. Packing List */}
        {currentTab === 'pl' && (
          <PackingListModule
            pos={pos}
            buyers={buyers}
            factories={factories}
            selectedPO={selectedPO}
            onSelectPO={setSelectedPO}
            packingMap={packingMap}
            onSavePacking={handleSavePacking}
          />
        )}

        {/* 10. Commercial Invoice */}
        {currentTab === 'ci' && (
          <CommercialInvoiceModule
            pos={pos}
            buyers={buyers}
            factories={factories}
            selectedPO={selectedPO}
            onSelectPO={setSelectedPO}
            ciMap={ciMap}
            onSaveCI={handleSaveCI}
            onDeleteCI={handleDeleteCI}
          />
        )}

        {/* 11. Accounts & Financials */}
        {currentTab === 'acc' && (
          <AccountsModule
            accounts={accounts}
            journalEntries={journalEntries}
            payments={payments}
            buyers={buyers}
            factories={factories}
            pos={pos}
            onSaveAccount={handleSaveAccount}
            onSaveJournalEntry={handleSaveJournalEntry}
            onSavePayment={handleSavePayment}
          />
        )}

        {/* 12. Human Resources */}
        {currentTab === 'hr' && (
          <HRModule
            employees={employees}
            leaves={leaves}
            salarySlips={salarySlips}
            onSaveEmployee={handleSaveEmployee}
            onDeleteEmployee={handleDeleteEmployee}
            onSaveLeave={handleSaveLeave}
            onUpdateLeaveStatus={handleUpdateLeaveStatus}
            onDeleteLeave={handleDeleteLeave}
            onUpdateSlip={handleUpdateSlip}
          />
        )}

        {/* 13. Reports */}
        {currentTab === 'rp' && (
          <ReportsModule
            pos={pos}
            buyers={buyers}
            factories={factories}
            inspections={inspections}
            taMap={taMap}
          />
        )}

        {/* 14. User & Role Management (RBAC) */}
        {currentTab === 'usr' && (
          <UserRoleManagement
            users={users}
            roles={roles}
            employees={employees}
            currentUser={currentUser}
            onSaveUser={handleSaveUser}
            onSaveRole={handleSaveRole}
          />
        )}
      </main>

      <Toast message={toastMessage} visible={toastVisible} />
    </div>
  );
}
