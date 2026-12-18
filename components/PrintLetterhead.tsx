'use client';
import React from 'react';

export default function PrintLetterhead({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <div className="print-only-lh">
      <div className="lh">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/logo.png" alt="Sourix Logo" />
        <b>Sourix Sourcing Private Limited</b>
      </div>
      <div className="print-page-title">
        {title}
        {subtitle && <div className="print-page-subtitle">{subtitle}</div>}
      </div>
    </div>
  );
}