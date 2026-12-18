'use client';

import React, { useEffect, useState } from 'react';
import { User } from '@/lib/types';

interface HeaderProps {
  user: User | null;
  onLogout: () => void;
}

export default function Header({ user, onLogout }: HeaderProps) {
  const [theme, setTheme] = useState<'light' | 'dark'>('light');

  useEffect(() => {
    const saved = localStorage.getItem('sourix_theme') as 'light' | 'dark' | null;
    if (saved) {
      setTheme(saved);
      document.documentElement.setAttribute('data-theme', saved);
    }
  }, []);

  const toggleTheme = () => {
    const next = theme === 'light' ? 'dark' : 'light';
    setTheme(next);
    localStorage.setItem('sourix_theme', next);
    document.documentElement.setAttribute('data-theme', next);
  };

  const initials = user?.name
    ? user.name
        .split(' ')
        .map(n => n[0])
        .slice(0, 2)
        .join('')
        .toUpperCase()
    : 'U';

  return (
    <header className="top-bar np">
      <div className="user-badge">
        <div className="user-avatar">{initials}</div>
        <div>
          <strong style={{ fontSize: '13px', display: 'block', color: 'var(--tx)' }}>
            {user?.name || 'Guest User'}
          </strong>
          <span style={{ fontSize: '11px', color: 'var(--mu)' }}>
            {user?.email || ''}
          </span>
        </div>
        <span className="role-pill" style={{ marginLeft: '8px' }}>
          🛡️ {user?.role?.name || 'Staff'}
        </span>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
        <button
          className="l"
          onClick={toggleTheme}
          title="Toggle Light / Dark Mode"
          style={{ padding: '5px 10px', fontSize: '12px' }}
        >
          {theme === 'dark' ? '☀️ Light' : '🌙 Dark'}
        </button>

        <button
          className="l"
          onClick={() => window.print()}
          title="Print Document"
          style={{ padding: '5px 10px', fontSize: '12px' }}
        >
          🖨️ Print
        </button>

        <button
          className="d"
          onClick={onLogout}
          style={{ padding: '5px 12px', fontSize: '12px' }}
        >
          🚪 Logout
        </button>
      </div>
    </header>
  );
}
