'use client';

import React, { useState } from 'react';
import { Employee, LeaveRequest, SalarySlipData } from '@/lib/types';
import { fmt, fmtDate } from '@/lib/utils';

interface HRModuleProps {
  employees: Employee[];
  leaves: LeaveRequest[];
  salarySlips: Record<string, SalarySlipData>;
  onSaveEmployee: (emp: Partial<Employee>) => void;
  onDeleteEmployee: (index: number) => void;
  onSaveLeave: (leave: Partial<LeaveRequest>) => void;
  onUpdateLeaveStatus: (index: number, status: 'Approved' | 'Rejected') => void;
  onDeleteLeave: (index: number) => void;
  onUpdateSlip: (key: string, field: 'al' | 'de', val: number) => void;
}

export default function HRModule({
  employees,
  leaves,
  salarySlips,
  onSaveEmployee,
  onDeleteEmployee,
  onSaveLeave,
  onUpdateLeaveStatus,
  onDeleteLeave,
  onUpdateSlip
}: HRModuleProps) {
  const [activeTab, setActiveTab] = useState<'ov' | 'emp' | 'lv' | 'pay'>('ov');
  const [searchEmp, setSearchEmp] = useState('');
  const [deptFilter, setDeptFilter] = useState('');

  // Add Employee Form State
  const [editingEmpIdx, setEditingEmpIdx] = useState<number | null>(null);
  const [empForm, setEmpForm] = useState<Partial<Employee>>({
    n: '',
    d: 'Merchandising',
    g: '',
    j: new Date().toISOString().slice(0, 10),
    s: 150000,
    p: ''
  });

  // Leave Form State
  const [leaveForm, setLeaveForm] = useState<Partial<LeaveRequest>>({
    e: employees[0]?.n || '',
    d: employees[0]?.d || 'Merchandising',
    t: 'Annual',
    f: '',
    to: '',
    r: '',
    st: 'Pending'
  });

  // Payroll / Slips State
  const [payMonth, setPayMonth] = useState('2026-10');
  const [payDept, setPayDept] = useState('');
  const [payEmployee, setPayEmployee] = useState('');
  const [slipMode, setSlipMode] = useState<'slips' | 'register'>('slips');

  const departments = [...new Set(employees.map(e => e.d).filter(Boolean))].sort();
  const totalPayroll = employees.reduce((acc, e) => acc + (Number(e.s) || 0), 0);
  const pendingLeaves = leaves.filter(l => l.st === 'Pending').length;

  const handleEditEmp = (idx: number) => {
    setEditingEmpIdx(idx);
    setEmpForm({ ...employees[idx] });
    setActiveTab('emp');
  };

  const handleEmpSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!empForm.n || !empForm.d || !empForm.s) {
      alert('Please fill Name, Department and Salary');
      return;
    }
    onSaveEmployee({
      ...empForm,
      id: editingEmpIdx !== null ? employees[editingEmpIdx]?.id : undefined
    });
    setEditingEmpIdx(null);
    setEmpForm({ n: '', d: 'Merchandising', g: '', j: new Date().toISOString().slice(0, 10), s: 150000, p: '' });
  };

  const handleLeaveSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!leaveForm.e || !leaveForm.f || !leaveForm.to) {
      alert('Please select employee, from date and to date');
      return;
    }
    const empObj = employees.find(emp => emp.n === leaveForm.e);
    onSaveLeave({
      ...leaveForm,
      d: empObj?.d || leaveForm.d
    });
    alert('Leave request submitted!');
    setLeaveForm({ e: employees[0]?.n || '', d: employees[0]?.d || 'Merchandising', t: 'Annual', f: '', to: '', r: '', st: 'Pending' });
  };

  const calculateDays = (from: string, to: string) => {
    if (!from || !to) return 0;
    const diff = (new Date(to).getTime() - new Date(from).getTime()) / 864e5;
    return diff >= 0 ? Math.round(diff) + 1 : 0;
  };

  const filteredEmployees = employees.filter(e => {
    if (deptFilter && e.d !== deptFilter) return false;
    if (searchEmp && !e.n.toLowerCase().includes(searchEmp.toLowerCase()) && !e.g.toLowerCase().includes(searchEmp.toLowerCase())) return false;
    return true;
  });

  return (
    <div>
      <div className="hrh">
        <div>
          <h2 style={{ margin: 0, color: '#fff' }}>Human Resources Management</h2>
          <span className="mini" style={{ color: '#dbe4f7' }}>Staff Directory · Leave Approvals · Monthly Payroll Slips</span>
        </div>
      </div>

      <div className="hrt np">
        <button className={activeTab === 'ov' ? 'on' : ''} onClick={() => setActiveTab('ov')}>
          📊 Overview
        </button>
        <button className={activeTab === 'emp' ? 'on' : ''} onClick={() => setActiveTab('emp')}>
          👥 Employees Directory
        </button>
        <button className={activeTab === 'lv' ? 'on' : ''} onClick={() => setActiveTab('lv')}>
          🗓️ Leave Requests ({pendingLeaves})
        </button>
        <button className={activeTab === 'pay' ? 'on' : ''} onClick={() => setActiveTab('pay')}>
          💰 Payroll &amp; Salary Slips
        </button>
      </div>

      {/* 1. OVERVIEW TAB */}
      {activeTab === 'ov' && (
        <div>
          <div className="kcs">
            <div className="kc">
              <i>👥</i>
              <div>
                <b>{employees.length}</b>
                <span>Total Employees</span>
              </div>
            </div>
            <div className="kc">
              <i>🏢</i>
              <div>
                <b>{departments.length}</b>
                <span>Departments</span>
              </div>
            </div>
            <div className="kc">
              <i>💰</i>
              <div>
                <b>PKR {fmt(totalPayroll)}</b>
                <span>Monthly Gross Payroll</span>
              </div>
            </div>
            <div className="kc">
              <i>⏳</i>
              <div>
                <b style={{ color: pendingLeaves > 0 ? 'var(--er)' : 'var(--ok)' }}>{pendingLeaves}</b>
                <span>Pending Leave Requests</span>
              </div>
            </div>
          </div>

          <div className="cols">
            <div>
              <h3>Departmental Payroll Distribution</h3>
              <div className="tw" style={{ padding: '12px' }}>
                {departments.map(d => {
                  const dEmps = employees.filter(e => e.d === d);
                  const dPay = dEmps.reduce((acc, e) => acc + (Number(e.s) || 0), 0);
                  const pct = Math.round((dPay / (totalPayroll || 1)) * 100);
                  return (
                    <div key={d} style={{ display: 'grid', gridTemplateColumns: '160px 60px 1fr 100px', gap: '8px', alignItems: 'center', margin: '6px 0' }}>
                      <b>{d}</b>
                      <span>{dEmps.length} staff</span>
                      <div className="bar" style={{ width: `${pct}%` }}></div>
                      <span style={{ textAlign: 'right', fontWeight: 600 }}>PKR {fmt(dPay)}</span>
                    </div>
                  );
                })}
              </div>
            </div>

            <div>
              <h3>Latest Leave Requests</h3>
              <div className="tw">
                <table>
                  <thead>
                    <tr>
                      <th>Employee</th>
                      <th>Type</th>
                      <th>Days</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {leaves.slice(-5).reverse().map((l, idx) => (
                      <tr key={idx}>
                        <td><b>{l.e}</b> ({l.d})</td>
                        <td>{l.t}</td>
                        <td>{calculateDays(l.f, l.to)} d</td>
                        <td>
                          <span className={`bdg ${l.st === 'Approved' ? 'a' : l.st === 'Rejected' ? 'r' : 'p'}`}>
                            {l.st}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 2. EMPLOYEES TAB */}
      {activeTab === 'emp' && (
        <div>
          <div className="fb np">
            <h3>{editingEmpIdx !== null ? 'Edit Employee Details' : '+ Register New Employee'}</h3>
            <form onSubmit={handleEmpSubmit}>
              <div className="g">
                <label>
                  Full Name*
                  <input
                    value={empForm.n || ''}
                    onChange={e => setEmpForm({ ...empForm, n: e.target.value })}
                    required
                  />
                </label>
                <label>
                  Department*
                  <input
                    list="deptsList"
                    value={empForm.d || ''}
                    onChange={e => setEmpForm({ ...empForm, d: e.target.value })}
                    required
                  />
                  <datalist id="deptsList">
                    {departments.map(d => <option key={d} value={d} />)}
                  </datalist>
                </label>
                <label>
                  Designation / Role
                  <input
                    value={empForm.g || ''}
                    onChange={e => setEmpForm({ ...empForm, g: e.target.value })}
                  />
                </label>
                <label>
                  Joining Date
                  <input
                    type="date"
                    value={empForm.j || ''}
                    onChange={e => setEmpForm({ ...empForm, j: e.target.value })}
                  />
                </label>
                <label>
                  Monthly Gross Salary (PKR)*
                  <input
                    type="number"
                    value={empForm.s || ''}
                    onChange={e => setEmpForm({ ...empForm, s: parseFloat(e.target.value) || 0 })}
                    required
                  />
                </label>
              </div>
              <div style={{ marginTop: '10px' }}>
                <button type="submit" className="s">
                  {editingEmpIdx !== null ? 'Update Employee' : 'Save Employee'}
                </button>
                {editingEmpIdx !== null && (
                  <button type="button" className="l" onClick={() => setEditingEmpIdx(null)}>
                    Cancel
                  </button>
                )}
              </div>
            </form>
          </div>

          <div className="fb np" style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
            <label style={{ flex: 1 }}>
              Search Employee:
              <input
                placeholder="Search by name or designation..."
                value={searchEmp}
                onChange={e => setSearchEmp(e.target.value)}
              />
            </label>
            <label style={{ width: '220px' }}>
              Filter by Department:
              <select value={deptFilter} onChange={e => setDeptFilter(e.target.value)}>
                <option value="">All Departments</option>
                {departments.map(d => <option key={d} value={d}>{d}</option>)}
              </select>
            </label>
          </div>

          <div className="tw">
            <table>
              <thead>
                <tr>
                  <th>Employee Name</th>
                  <th>Department</th>
                  <th>Designation</th>
                  <th>Joining Date</th>
                  <th>Gross Salary</th>
                  <th>Annual Package</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredEmployees.map((emp, idx) => (
                  <tr key={emp.id || emp.n}>
                    <td><b>{emp.n}</b></td>
                    <td>{emp.d}</td>
                    <td>{emp.g}</td>
                    <td>{fmtDate(emp.j)}</td>
                    <td><b>PKR {fmt(emp.s)}</b></td>
                    <td>PKR {fmt(emp.s * 12)}</td>
                    <td>
                      <a className="lk" onClick={() => handleEditEmp(idx)}>
                        Edit
                      </a>
                      {' · '}
                      <a
                        className="lk"
                        style={{ color: 'var(--er)' }}
                        onClick={() => {
                          if (confirm(`Remove employee ${emp.n}?`)) {
                            onDeleteEmployee(idx);
                          }
                        }}
                      >
                        Remove
                      </a>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 3. LEAVE REQUESTS TAB */}
      {activeTab === 'lv' && (
        <div>
          <div className="fb np">
            <h3>Submit Leave Request</h3>
            <form onSubmit={handleLeaveSubmit}>
              <div className="g">
                <label>
                  Employee Name*
                  <select
                    value={leaveForm.e}
                    onChange={e => {
                      const empObj = employees.find(emp => emp.n === e.target.value);
                      setLeaveForm({ ...leaveForm, e: e.target.value, d: empObj?.d });
                    }}
                    required
                  >
                    {employees.map(emp => (
                      <option key={emp.id || emp.n} value={emp.n}>
                        {emp.n} ({emp.d})
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  Leave Type
                  <select
                    value={leaveForm.t}
                    onChange={e => setLeaveForm({ ...leaveForm, t: e.target.value as any })}
                  >
                    <option value="Annual">Annual Leave</option>
                    <option value="Sick">Sick Leave</option>
                    <option value="Casual">Casual Leave</option>
                    <option value="Unpaid">Unpaid Leave</option>
                  </select>
                </label>
                <label>
                  From Date*
                  <input
                    type="date"
                    value={leaveForm.f}
                    onChange={e => setLeaveForm({ ...leaveForm, f: e.target.value })}
                    required
                  />
                </label>
                <label>
                  To Date*
                  <input
                    type="date"
                    value={leaveForm.to}
                    onChange={e => setLeaveForm({ ...leaveForm, to: e.target.value })}
                    required
                  />
                </label>
                <label>
                  Reason / Comments
                  <input
                    value={leaveForm.r || ''}
                    onChange={e => setLeaveForm({ ...leaveForm, r: e.target.value })}
                  />
                </label>
              </div>
              <button type="submit" className="s" style={{ marginTop: '10px' }}>
                Submit Leave Application
              </button>
            </form>
          </div>

          <h3>Leave Applications Records</h3>
          <div className="tw np">
            <table>
              <thead>
                <tr>
                  <th>Employee</th>
                  <th>Department</th>
                  <th>Leave Type</th>
                  <th>From</th>
                  <th>To</th>
                  <th>Total Days</th>
                  <th>Reason</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {leaves.map((l, idx) => (
                  <tr key={l.id || idx}>
                    <td><b>{l.e}</b></td>
                    <td>{l.d}</td>
                    <td>{l.t}</td>
                    <td>{fmtDate(l.f)}</td>
                    <td>{fmtDate(l.to)}</td>
                    <td><b>{calculateDays(l.f, l.to)} days</b></td>
                    <td>{l.r || '-'}</td>
                    <td>
                      <span className={`bdg ${l.st === 'Approved' ? 'a' : l.st === 'Rejected' ? 'r' : 'p'}`}>
                        {l.st}
                      </span>
                    </td>
                    <td>
                      {l.st !== 'Approved' && (
                        <a className="lk" onClick={() => onUpdateLeaveStatus(idx, 'Approved')} style={{ color: 'var(--ok)', marginRight: '6px' }}>
                          Approve
                        </a>
                      )}
                      {l.st !== 'Rejected' && (
                        <a className="lk" onClick={() => onUpdateLeaveStatus(idx, 'Rejected')} style={{ color: 'var(--er)', marginRight: '6px' }}>
                          Reject
                        </a>
                      )}
                      <a className="lk" onClick={() => onDeleteLeave(idx)}>
                        Delete
                      </a>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 4. PAYROLL & SALARY SLIPS TAB */}
      {activeTab === 'pay' && (
        <div>
          <div className="fb np">
            <h3>Payroll Generator &amp; Slips</h3>
            <div className="g">
              <label>
                Pay Month
                <input
                  type="month"
                  value={payMonth}
                  onChange={e => setPayMonth(e.target.value)}
                />
              </label>
              <label>
                Department
                <select value={payDept} onChange={e => setPayDept(e.target.value)}>
                  <option value="">All Departments</option>
                  {departments.map(d => <option key={d} value={d}>{d}</option>)}
                </select>
              </label>
              <label>
                Employee (Optional)
                <select value={payEmployee} onChange={e => setPayEmployee(e.target.value)}>
                  <option value="">All Staff</option>
                  {employees.map(emp => <option key={emp.n} value={emp.n}>{emp.n}</option>)}
                </select>
              </label>
              <label>
                View Format
                <select value={slipMode} onChange={e => setSlipMode(e.target.value as any)}>
                  <option value="slips">Individual Salary Slips</option>
                  <option value="register">Payroll Register Table</option>
                </select>
              </label>
            </div>
            <div style={{ marginTop: '10px' }}>
              <button onClick={() => window.print()}>
                🖨️ Print Slips / Register
              </button>
            </div>
          </div>

          {/* Render Individual Slips */}
          {slipMode === 'slips' ? (
            <div>
              {employees
                .filter(e => (!payDept || e.d === payDept) && (!payEmployee || e.n === payEmployee))
                .map((emp, idx) => {
                  const slipKey = `${payMonth}|${emp.n}`;
                  const slip = salarySlips[slipKey] || { al: 0, de: 0 };
                  const netPay = emp.s + (Number(slip.al) || 0) - (Number(slip.de) || 0);

                  return (
                    <div key={emp.n} className="doc pdoc slip" style={{ marginBottom: '24px' }}>
                      <div className="lh">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src="/logo.png" alt="Sourix Logo" />
                        <b>Sourix Sourcing Private Limited</b>
                      </div>

                      <div className="cqa">
                        <div className="qt" style={{ justifyContent: 'center' }}>
                          <div className="qt1">SALARY PAYSLIP - {payMonth}</div>
                        </div>

                        <table className="ib">
                          <tbody>
                            <tr>
                              <td>Employee Name</td>
                              <td><b>{emp.n}</b></td>
                              <td>Slip Number</td>
                              <td>SL-{payMonth.replace('-', '')}-{String(idx + 1).padStart(3, '0')}</td>
                            </tr>
                            <tr>
                              <td>Department</td>
                              <td>{emp.d}</td>
                              <td>Designation</td>
                              <td>{emp.g}</td>
                            </tr>
                            <tr>
                              <td>Joining Date</td>
                              <td>{emp.j}</td>
                              <td>Pay Period</td>
                              <td>{payMonth}</td>
                            </tr>
                          </tbody>
                        </table>

                        <table style={{ width: '100%', marginTop: '12px' }}>
                          <thead>
                            <tr>
                              <th>Earnings &amp; Allowances</th>
                              <th style={{ textAlign: 'right' }}>Amount (PKR)</th>
                              <th>Deductions</th>
                              <th style={{ textAlign: 'right' }}>Amount (PKR)</th>
                            </tr>
                          </thead>
                          <tbody>
                            <tr>
                              <td>Basic / Gross Salary</td>
                              <td style={{ textAlign: 'right' }}><b>{fmt(emp.s)}</b></td>
                              <td>Tax &amp; Provident / EOBI</td>
                              <td style={{ textAlign: 'right' }}>
                                <input
                                  type="number"
                                  className="np"
                                  style={{ width: '100px', textAlign: 'right' }}
                                  value={slip.de}
                                  onChange={e => onUpdateSlip(slipKey, 'de', parseFloat(e.target.value) || 0)}
                                />
                                <span className="pdoc pv">{fmt(slip.de)}</span>
                              </td>
                            </tr>
                            <tr>
                              <td>Allowances / Bonus</td>
                              <td style={{ textAlign: 'right' }}>
                                <input
                                  type="number"
                                  className="np"
                                  style={{ width: '100px', textAlign: 'right' }}
                                  value={slip.al}
                                  onChange={e => onUpdateSlip(slipKey, 'al', parseFloat(e.target.value) || 0)}
                                />
                                <span className="pdoc pv">{fmt(slip.al)}</span>
                              </td>
                              <td></td>
                              <td></td>
                            </tr>
                          </tbody>
                        </table>

                        <div className="net">
                          <span>NET SALARY PAYABLE</span>
                          <span>PKR {fmt(netPay)}</span>
                        </div>

                        <div className="cols" style={{ marginTop: '48px' }}>
                          <div>
                            ___________________________________<br />
                            <strong>Employee Signature</strong>
                          </div>
                          <div>
                            ___________________________________<br />
                            <strong>Finance &amp; HR Manager Signature</strong>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
            </div>
          ) : (
            /* Payroll Register Table */
            <div className="doc pdoc">
              <h3 style={{ marginTop: 0 }}>Payroll Register - {payMonth}</h3>
              <table className="qdt">
                <thead>
                  <tr>
                    <th>Employee</th>
                    <th>Department</th>
                    <th>Designation</th>
                    <th style={{ textAlign: 'right' }}>Gross (PKR)</th>
                    <th style={{ textAlign: 'right' }}>Allowances</th>
                    <th style={{ textAlign: 'right' }}>Deductions</th>
                    <th style={{ textAlign: 'right' }}>Net Payable (PKR)</th>
                  </tr>
                </thead>
                <tbody>
                  {employees
                    .filter(e => (!payDept || e.d === payDept) && (!payEmployee || e.n === payEmployee))
                    .map(emp => {
                      const slipKey = `${payMonth}|${emp.n}`;
                      const slip = salarySlips[slipKey] || { al: 0, de: 0 };
                      const net = emp.s + (Number(slip.al) || 0) - (Number(slip.de) || 0);
                      return (
                        <tr key={emp.n}>
                          <td><b>{emp.n}</b></td>
                          <td>{emp.d}</td>
                          <td>{emp.g}</td>
                          <td style={{ textAlign: 'right' }}>{fmt(emp.s)}</td>
                          <td style={{ textAlign: 'right' }}>{fmt(slip.al)}</td>
                          <td style={{ textAlign: 'right' }}>{fmt(slip.de)}</td>
                          <td style={{ textAlign: 'right' }}><b>{fmt(net)}</b></td>
                        </tr>
                      );
                    })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
