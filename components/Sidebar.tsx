'use client';

import React from 'react';
import { User } from '@/lib/types';
import { canAccessTab } from '@/lib/rbac';

interface SidebarProps {
  currentTab: string;
  onTabChange: (tab: string) => void;
  user: User | null;
}

export const ALL_NAV_ITEMS = [
  { key: 'd', icon: '📊', label: 'Dashboard' },
  { key: 'usr', icon: '🔐', label: 'Role & User Access' },
  { key: 'hr', icon: '👥', label: 'HR & Payroll' },
  { key: 'acc', icon: '💰', label: 'Accounts & Finance' },
  { key: 'b', icon: '🏢', label: 'Buyers' },
  { key: 'f', icon: '🏭', label: 'Factories' },
  { key: 'cs', icon: '🧮', label: 'Cost Sheet' },
  { key: 'po', icon: '📝', label: 'Purchase Orders' },
  { key: 'pi', icon: '💵', label: 'Proforma Invoice' },
  { key: 'ta', icon: '⏱', label: 'T&A Plan' },
  { key: 'pl', icon: '📦', label: 'Packing List' },
  { key: 'qa', icon: '🔍', label: 'QA Inspection' },
  { key: 'ci', icon: '🚢', label: 'Commercial Invoice' },
  { key: 'rp', icon: '📈', label: 'Reports' }
];

export default function Sidebar({ currentTab, onTabChange, user }: SidebarProps) {
  const visibleNavItems = ALL_NAV_ITEMS.filter(item => {
    // If not logged in yet, allow viewing
    if (!user) return true;
    return canAccessTab(user, item.key);
  });

  return (
    <aside className="np">
      <div className="lg">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/logo.png" alt="Sourix Sourcing Private Limited Logo" />
      </div>
      <small>
        Sourix Sourcing Private Limited
      </small>

      <nav id="nav" style={{ display: 'flex', flexDirection: 'column', gap: '2px', flex: 1 }}>
        {visibleNavItems.map(item => {
          const isActive = currentTab === item.key || (currentTab === 'pv' && item.key === 'po');
          return (
            <button
              key={item.key}
              type="button"
              className={`nav-btn ${isActive ? 'on' : ''}`}
              onClick={() => onTabChange(item.key)}
            >
              <span>{item.icon}</span>
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      <div style={{ padding: '8px 4px', borderTop: '1px solid rgba(255,255,255,0.1)', marginTop: 'auto' }}>
        <div style={{ fontSize: '10px', color: '#c59a2e', fontWeight: 600, textTransform: 'uppercase' }}>
          Role Assigned:
        </div>
        <div style={{ fontSize: '11px', color: '#fff', fontWeight: 700 }}>
          {user?.role?.name || 'Administrator'}
        </div>
      </div>
    </aside>
  );
}