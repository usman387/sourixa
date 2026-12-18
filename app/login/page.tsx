'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('admin@sourix.com');
  const [password, setPassword] = useState('admin123');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleLogin = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Login failed');
      }

      // Store in localStorage for fast local client hydration
      localStorage.setItem('sourix_current_user', JSON.stringify(data.user));
      router.push('/');
    } catch (err: any) {
      setError(err.message || 'Invalid credentials');
    } finally {
      setLoading(false);
    }
  };

  const quickLogin = (userEmail: string, userPass: string) => {
    setEmail(userEmail);
    setPassword(userPass);
    setTimeout(() => {
      // Auto submit with new credentials
      fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: userEmail, password: userPass })
      })
        .then(r => r.json())
        .then(data => {
          if (data.success) {
            localStorage.setItem('sourix_current_user', JSON.stringify(data.user));
            router.push('/');
          }
        });
    }, 100);
  };

  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'linear-gradient(135deg, #0b2455 0%, #1a3f86 100%)',
        padding: '16px'
      }}
    >
      <div
        className="doc"
        style={{
          width: '100%',
          maxWidth: '440px',
          background: '#ffffff',
          borderRadius: '12px',
          border: '1px solid #d8dce7',
          borderTop: '5px solid #c59a2e',
          boxShadow: '0 8px 30px rgba(0, 0, 0, 0.25)',
          padding: '24px'
        }}
      >
        <div style={{ textAlign: 'center', marginBottom: '16px' }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/logo.png"
            alt="Sourix Sourcing Logo"
            style={{ maxHeight: '60px', margin: '0 auto', display: 'block' }}
          />
          <h2 style={{ fontSize: '20px', margin: '10px 0 2px', color: '#0b2455' }}>
            Sourix Sourcing ERP
          </h2>
          <span style={{ fontSize: '12px', color: '#5f6a82' }}>
            Enterprise Resource Planning · Next.js &amp; PostgreSQL
          </span>
        </div>

        {error && (
          <div
            style={{
              background: '#fbe3e0',
              border: '1px solid #c0392b',
              color: '#c0392b',
              padding: '8px 12px',
              borderRadius: '6px',
              fontSize: '12px',
              marginBottom: '14px'
            }}
          >
            {error}
          </div>
        )}

        <form onSubmit={handleLogin}>
          <div style={{ marginBottom: '12px' }}>
            <label style={{ color: '#0f1d3d', fontWeight: 600 }}>Email Address</label>
            <input
              type="email"
              value={email}
              onChange={e => setEmail(e.target.value)}
              placeholder="e.g. admin@sourix.com"
              required
              style={{ background: '#f4f5f9' }}
            />
          </div>

          <div style={{ marginBottom: '16px' }}>
            <label style={{ color: '#0f1d3d', fontWeight: 600 }}>Password</label>
            <input
              type="password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              placeholder="••••••••"
              required
              style={{ background: '#f4f5f9' }}
            />
          </div>

          <button
            type="submit"
            className="s"
            disabled={loading}
            style={{
              width: '100%',
              justifyContent: 'center',
              padding: '10px',
              fontSize: '14px',
              fontWeight: 700
            }}
          >
            {loading ? 'Authenticating...' : 'Sign In to ERP'}
          </button>
        </form>

        <div style={{ marginTop: '20px', borderTop: '1px solid #d8dce7', paddingTop: '16px' }}>
          <span style={{ fontSize: '11px', fontWeight: 700, color: '#0b2455', textTransform: 'uppercase' }}>
            Quick 1-Click Role Login:
          </span>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px', marginTop: '8px' }}>
            <button
              type="button"
              className="l"
              style={{ fontSize: '11px', padding: '5px' }}
              onClick={() => quickLogin('admin@sourix.com', 'admin123')}
            >
              👑 Super Admin
            </button>
            <button
              type="button"
              className="l"
              style={{ fontSize: '11px', padding: '5px' }}
              onClick={() => quickLogin('hina@sourix.com', 'user123')}
            >
              📝 Merchandiser
            </button>
            <button
              type="button"
              className="l"
              style={{ fontSize: '11px', padding: '5px' }}
              onClick={() => quickLogin('zain@sourix.com', 'user123')}
            >
              💰 Accounts &amp; Finance
            </button>
            <button
              type="button"
              className="l"
              style={{ fontSize: '11px', padding: '5px' }}
              onClick={() => quickLogin('omar@sourix.com', 'user123')}
            >
              🔍 QA/QC Manager
            </button>
            <button
              type="button"
              className="l"
              style={{ fontSize: '11px', padding: '5px', gridColumn: 'span 2' }}
              onClick={() => quickLogin('ayesha@sourix.com', 'user123')}
            >
              🚢 Shipping &amp; Documentation Officer
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
