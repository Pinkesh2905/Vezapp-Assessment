'use client';

import React, { useState } from 'react';
import { Eye, EyeOff, Lock, User } from 'lucide-react';
import { WelcomeShell } from '@/components/brand/WelcomeShell';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { ErrorNote } from '@/components/ui/States';

export default function AdminLoginPage() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [visible, setVisible] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const login = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const data = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: username.trim(), password }),
      }).then((r) => r.json());
      if (data.success) {
        window.location.href = '/admin';
        return;
      }
      setError(data.error || 'Wrong username or password.');
    } catch {
      setError('Could not reach the server. Check your internet and try again.');
    }
    setBusy(false);
  };

  return (
    <WelcomeShell markSide="left">
      <div className="grid items-center gap-8 lg:grid-cols-[1fr_440px] lg:gap-16">
        <div>
          <h1 className="text-[40px] font-extrabold leading-[1.04] tracking-[-0.045em] text-gray-950 sm:text-[60px]">
            Welcome <span className="text-bar">back</span>
          </h1>
          <p className="mt-4 max-w-sm text-[17px] leading-relaxed text-gray-600">Send tests, follow your candidates and compare their results.</p>
        </div>
        <form onSubmit={login} className="panel space-y-4 p-6 !shadow-raised sm:p-8">
          {error && <ErrorNote>{error}</ErrorNote>}
          <div className="relative">
            <Input label="Username" name="username" className="!min-h-12 !pl-11" autoComplete="username" autoCapitalize="none" spellCheck={false} value={username} onChange={(e) => setUsername(e.target.value)} required />
            <User className="pointer-events-none absolute bottom-[14px] left-4 h-5 w-5 text-brand" aria-hidden="true" />
          </div>
          <div className="relative">
            <Input label="Password" name="password" className="!min-h-12 !pl-11 !pr-12" type={visible ? 'text' : 'password'} autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required />
            <Lock className="pointer-events-none absolute bottom-[14px] left-4 h-5 w-5 text-brand" aria-hidden="true" />
            <button type="button" onClick={() => setVisible(!visible)} aria-pressed={visible} aria-label="Show password" title="Show password" className="absolute bottom-0.5 right-0.5 flex h-11 w-11 items-center justify-center rounded-md text-gray-500 hover:text-gray-950 active:text-brand">
              {visible ? <EyeOff className="h-5 w-5" aria-hidden="true" /> : <Eye className="h-5 w-5" aria-hidden="true" />}
            </button>
          </div>
          <Button type="submit" size="lg" isLoading={busy} className="!mt-6 w-full">Log in</Button>
        </form>
      </div>
    </WelcomeShell>
  );
}
