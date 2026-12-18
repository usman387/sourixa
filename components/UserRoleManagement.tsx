'use client';

import React, { useState } from 'react';
import { User, Role, Employee, Permission } from '@/lib/types';
import { ALL_PERMISSIONS } from '@/lib/rbac';

interface UserRoleManagementProps {
  users: User[];
  roles: Role[];
  employees: Employee[];
  currentUser: User | null;
  onSaveUser: (userData: Partial<User> & { password?: string }) => void;
  onSaveRole: (roleData: Partial<Role>) => void;
}

export default function UserRoleManagement({
  users,
  roles,
  employees,
  currentUser,
  onSaveUser,
  onSaveRole
}: UserRoleManagementProps) {
  const [activeSubTab, setActiveSubTab] = useState<'users' | 'roles'>('users');

  // User form state
  const [isNewUserOpen, setIsNewUserOpen] = useState(false);
  const [editingUserId, setEditingUserId] = useState<string | null>(null);
  const [userForm, setUserForm] = useState<{
    name: string;
    email: string;
    roleId: string;
    employeeId: string;
    password: string;
    isActive: boolean;
  }>({
    name: '',
    email: '',
    roleId: roles[1]?.id || 'role-merchandiser',
    employeeId: '',
    password: '',
    isActive: true
  });

  // Role form state
  const [isNewRoleOpen, setIsNewRoleOpen] = useState(false);
  const [editingRoleId, setEditingRoleId] = useState<string | null>(null);
  const [roleForm, setRoleForm] = useState<{
    name: string;
    description: string;
    permissions: Permission[];
  }>({
    name: '',
    description: '',
    permissions: []
  });

  // Handle User Edit
  const handleEditUser = (u: User) => {
    setEditingUserId(u.id);
    setUserForm({
      name: u.name,
      email: u.email,
      roleId: u.roleId,
      employeeId: u.employeeId || '',
      password: '',
      isActive: u.isActive
    });
    setIsNewUserOpen(true);
  };

  const handleUserSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!userForm.name || !userForm.email || !userForm.roleId) {
      alert('Please fill Name, Email and Role');
      return;
    }

    onSaveUser({
      id: editingUserId || undefined,
      name: userForm.name,
      email: userForm.email,
      roleId: userForm.roleId,
      employeeId: userForm.employeeId || undefined,
      password: userForm.password || undefined,
      isActive: userForm.isActive
    });

    setEditingUserId(null);
    setIsNewUserOpen(false);
    setUserForm({
      name: '',
      email: '',
      roleId: roles[1]?.id || 'role-merchandiser',
      employeeId: '',
      password: '',
      isActive: true
    });
  };

  // Quick Role Assignment from Table
  const handleQuickRoleChange = (userId: string, newRoleId: string) => {
    const targetUser = users.find(u => u.id === userId);
    if (!targetUser) return;
    onSaveUser({
      id: userId,
      roleId: newRoleId
    });
  };

  // Handle Role Edit
  const handleEditRole = (r: Role) => {
    setEditingRoleId(r.id);
    setRoleForm({
      name: r.name,
      description: r.description || '',
      permissions: r.permissions || []
    });
    setIsNewRoleOpen(true);
  };

  const togglePermission = (permCode: Permission) => {
    setRoleForm(prev => {
      const exists = prev.permissions.includes(permCode);
      return {
        ...prev,
        permissions: exists
          ? prev.permissions.filter(p => p !== permCode)
          : [...prev.permissions, permCode]
      };
    });
  };

  const handleRoleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!roleForm.name) {
      alert('Role name is required');
      return;
    }

    onSaveRole({
      id: editingRoleId || undefined,
      name: roleForm.name,
      description: roleForm.description,
      permissions: roleForm.permissions
    });

    setEditingRoleId(null);
    setIsNewRoleOpen(false);
    setRoleForm({ name: '', description: '', permissions: [] });
  };

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
        <h2>User Accounts &amp; Role-Based Access Control (RBAC)</h2>
        <div style={{ display: 'flex', gap: '8px' }}>
          <button
            className={activeSubTab === 'users' ? 'on' : 'l'}
            onClick={() => setActiveSubTab('users')}
          >
            👥 User Accounts &amp; Assignments
          </button>
          <button
            className={activeSubTab === 'roles' ? 'on' : 'l'}
            onClick={() => setActiveSubTab('roles')}
          >
            🛡️ Roles &amp; Permissions Matrix
          </button>
        </div>
      </div>

      {/* 1. USERS TAB */}
      {activeSubTab === 'users' && (
        <div>
          <div className="np" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
            <p style={{ margin: 0, color: 'var(--mu)', fontSize: '13px' }}>
              Assign role-based access to staff members so each employee only sees modules authorized for their duties.
            </p>
            <button className="s" onClick={() => { setIsNewUserOpen(!isNewUserOpen); setEditingUserId(null); }}>
              + Create User Account
            </button>
          </div>

          {/* User Form */}
          {isNewUserOpen && (
            <div className="fb np" style={{ marginBottom: '16px' }}>
              <h4>{editingUserId ? 'Edit User & Role Assignment' : 'Register New ERP User'}</h4>
              <form onSubmit={handleUserSubmit}>
                <div className="g">
                  <label>
                    Full Name*
                    <input
                      value={userForm.name}
                      onChange={e => setUserForm({ ...userForm, name: e.target.value })}
                      required
                    />
                  </label>
                  <label>
                    Email Address (Login Username)*
                    <input
                      type="email"
                      value={userForm.email}
                      onChange={e => setUserForm({ ...userForm, email: e.target.value })}
                      required
                    />
                  </label>
                  <label>
                    Assign Role*
                    <select
                      value={userForm.roleId}
                      onChange={e => setUserForm({ ...userForm, roleId: e.target.value })}
                      required
                    >
                      {roles.map(r => (
                        <option key={r.id} value={r.id}>
                          {r.name} ({r.permissions?.length || 0} permissions)
                        </option>
                      ))}
                    </select>
                  </label>
                  <label>
                    Link to HR Employee (Optional)
                    <select
                      value={userForm.employeeId}
                      onChange={e => {
                        const emp = employees.find(x => x.id === e.target.value);
                        setUserForm({
                          ...userForm,
                          employeeId: e.target.value,
                          name: emp?.n || userForm.name
                        });
                      }}
                    >
                      <option value="">- None (External User) -</option>
                      {employees.map(emp => (
                        <option key={emp.id} value={emp.id}>
                          {emp.n} ({emp.d} - {emp.g})
                        </option>
                      ))}
                    </select>
                  </label>
                  <label>
                    Password {editingUserId && '(Leave blank to keep current)'}
                    <input
                      type="password"
                      placeholder={editingUserId ? '••••••••' : 'Enter password'}
                      value={userForm.password}
                      onChange={e => setUserForm({ ...userForm, password: e.target.value })}
                      required={!editingUserId}
                    />
                  </label>
                  <label>
                    Account Active Status
                    <select
                      value={userForm.isActive ? 'true' : 'false'}
                      onChange={e => setUserForm({ ...userForm, isActive: e.target.value === 'true' })}
                    >
                      <option value="true">Active (Access Allowed)</option>
                      <option value="false">Inactive (Suspended)</option>
                    </select>
                  </label>
                </div>
                <div style={{ marginTop: '10px' }}>
                  <button type="submit" className="s">
                    Save User
                  </button>
                  <button
                    type="button"
                    className="l"
                    onClick={() => {
                      setIsNewUserOpen(false);
                      setEditingUserId(null);
                    }}
                  >
                    Cancel
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* Users Table */}
          <div className="tw">
            <table>
              <thead>
                <tr>
                  <th>User / Employee Name</th>
                  <th>Login Email</th>
                  <th>Assigned Role</th>
                  <th>Linked HR Profile</th>
                  <th>Status</th>
                  <th>Quick Role Assignment</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {users.map(u => {
                  const roleObj = roles.find(r => r.id === u.roleId) || u.role;
                  return (
                    <tr key={u.id}>
                      <td>
                        <b>{u.name}</b>
                        {currentUser?.id === u.id && (
                          <span className="p ok" style={{ marginLeft: '6px', fontSize: '10px' }}>
                            You
                          </span>
                        )}
                      </td>
                      <td>{u.email}</td>
                      <td>
                        <span className="role-pill">
                          🛡️ {roleObj?.name || 'Staff'}
                        </span>
                      </td>
                      <td>{u.employeeName || (u.employeeId ? 'Linked' : '-')}</td>
                      <td>
                        <span className={`p ${u.isActive ? 'ok' : 'er'}`}>
                          {u.isActive ? 'Active' : 'Disabled'}
                        </span>
                      </td>
                      <td>
                        <select
                          value={u.roleId}
                          onChange={e => handleQuickRoleChange(u.id, e.target.value)}
                          style={{ padding: '2px 4px', fontSize: '12px', minWidth: '160px' }}
                        >
                          {roles.map(r => (
                            <option key={r.id} value={r.id}>
                              {r.name}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td>
                        <a className="lk" onClick={() => handleEditUser(u)}>
                          Edit
                        </a>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 2. ROLES & PERMISSIONS TAB */}
      {activeSubTab === 'roles' && (
        <div>
          <div className="np" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
            <p style={{ margin: 0, color: 'var(--mu)', fontSize: '13px' }}>
              Define roles and configure granular permissions across all ERP modules.
            </p>
            <button className="s" onClick={() => { setIsNewRoleOpen(!isNewRoleOpen); setEditingRoleId(null); }}>
              + Create Custom Role
            </button>
          </div>

          {/* Add / Edit Role Form */}
          {isNewRoleOpen && (
            <div className="fb np" style={{ marginBottom: '16px' }}>
              <h4>{editingRoleId ? 'Customize Role Permissions' : 'Create New Custom Role'}</h4>
              <form onSubmit={handleRoleSubmit}>
                <div className="g">
                  <label>
                    Role Title*
                    <input
                      value={roleForm.name}
                      onChange={e => setRoleForm({ ...roleForm, name: e.target.value })}
                      required
                    />
                  </label>
                  <label>
                    Description
                    <input
                      value={roleForm.description}
                      onChange={e => setRoleForm({ ...roleForm, description: e.target.value })}
                      placeholder="Role purpose & scope"
                    />
                  </label>
                </div>

                {/* Permission Matrix Checkboxes */}
                <h4 style={{ marginTop: '14px' }}>Module Permissions Matrix</h4>
                <div className="perm-matrix">
                  {ALL_PERMISSIONS.map(group => (
                    <div key={group.name} className="perm-group">
                      <h4>{group.name}</h4>
                      {group.permissions.map(perm => (
                        <div key={perm.code} className="perm-item">
                          <input
                            type="checkbox"
                            id={`perm-${perm.code}`}
                            checked={roleForm.permissions.includes(perm.code)}
                            onChange={() => togglePermission(perm.code)}
                          />
                          <label htmlFor={`perm-${perm.code}`} style={{ cursor: 'pointer', margin: 0 }}>
                            <strong>{perm.label}</strong>
                            <span style={{ display: 'block', fontSize: '10.5px', color: 'var(--mu)' }}>
                              {perm.description}
                            </span>
                          </label>
                        </div>
                      ))}
                    </div>
                  ))}
                </div>

                <div style={{ marginTop: '12px' }}>
                  <button type="submit" className="s">
                    Save Role Permissions
                  </button>
                  <button
                    type="button"
                    className="l"
                    onClick={() => {
                      setIsNewRoleOpen(false);
                      setEditingRoleId(null);
                    }}
                  >
                    Cancel
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* Roles Cards */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '14px' }}>
            {roles.map(r => (
              <div key={r.id} className="doc" style={{ padding: '16px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <h3 style={{ margin: 0, color: 'var(--ac)' }}>🛡️ {r.name}</h3>
                  {r.isSystem && (
                    <span className="p" style={{ fontSize: '10px' }}>
                      System Role
                    </span>
                  )}
                </div>
                <p style={{ fontSize: '12px', color: 'var(--mu)', margin: '6px 0 10px' }}>
                  {r.description || 'Custom defined role permissions'}
                </p>

                <div style={{ fontSize: '12px', marginBottom: '12px' }}>
                  <strong>Authorized Permissions: </strong>
                  <span className="role-pill">{r.permissions?.length || 0} Modules</span>
                </div>

                <div style={{ display: 'flex', gap: '6px' }}>
                  <button
                    type="button"
                    className="l"
                    style={{ fontSize: '11px', padding: '4px 8px' }}
                    onClick={() => handleEditRole(r)}
                  >
                    Customize Permissions
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
