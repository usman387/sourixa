'use client';

import React from 'react';

interface ToastProps {
  message: string;
  visible: boolean;
}

export default function Toast({ message, visible }: ToastProps) {
  return (
    <div id="toast" className={visible ? 'show' : ''}>
      {message}
    </div>
  );
}
