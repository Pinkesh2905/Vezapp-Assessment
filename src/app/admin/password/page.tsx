'use client';

import React, { useState } from 'react';
import { Check } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { ErrorNote, PageHeader } from '@/components/ui/States';
import { PASSWORD_MIN, passwordProblem } from '@/lib/password-rules';
import { adminFetch } from '@/lib/admin-fetch';

export default function ChangePasswordPage() {
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [repeat, setRepeat] = useState('');
  const [visible, setVisible] = useState(false);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<{ field?: 'current' | 'next' | 'repeat'; text: string } | null>(null);

  const edit = (set: (v: string) => void) => (e: React.ChangeEvent<HTMLInputElement>) => {
    set(e.target.value);
    setError(null);
    setDone(false);
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!current) return setError({ field: 'current', text: 'Type the current password.' });
    const problem = passwordProblem(next, current);
    if (problem) return setError({ field: 'next', text: problem });
    if (next !== repeat) return setError({ field: 'repeat', text: 'The two new passwords are not the same.' });

    setBusy(true);
    setError(null);
    try {
      const res = await adminFetch('/api/auth/password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ currentPassword: current, newPassword: next }),
      });
      const data = await res.json();
      if (data.success) {
        setDone(true);
        setCurrent('');
        setNext('');
        setRepeat('');
        setVisible(false);
      } else setError({ field: res.status === 403 ? 'current' : undefined, text: data.error });
    } catch {
      setError({ text: 'Could not reach the server. Check your internet and try again.' });
    }
    setBusy(false);
  };

  const type = visible ? 'text' : 'password';
  const errorOf = (field: string) => (error?.field === field ? error.text : undefined);

  return (
    <div className="mx-auto max-w-lg">
      <PageHeader title="Change password" note="This logs out all your other devices. Tests in progress are not affected." />
      <form onSubmit={save} className="panel space-y-5 p-5 sm:p-7" noValidate>
        {done && (
          <p role="status" className="flex items-center gap-2 rounded-md border border-correct/30 bg-correct-tint px-3 py-2.5 text-sm font-medium text-correct">
            <Check className="h-4 w-4 shrink-0" aria-hidden="true" /> Password changed. Use the new one the next time you log in.
          </p>
        )}
        {error && !error.field && <ErrorNote>{error.text}</ErrorNote>}
        {/* Lets a password manager save the new password under the right name */}
        <input type="text" name="username" autoComplete="username" value="admin" readOnly hidden />
        <Input label="Current password" name="current" type={type} autoComplete="current-password" value={current} onChange={edit(setCurrent)} error={errorOf('current')} />
        <Input label="New password" name="new" type={type} autoComplete="new-password" helperText={`At least ${PASSWORD_MIN} characters. Three or four random words work well.`} value={next} onChange={edit(setNext)} error={errorOf('next')} />
        <Input label="New password again" name="repeat" type={type} autoComplete="new-password" value={repeat} onChange={edit(setRepeat)} error={errorOf('repeat')} />
        <label className="flex min-h-11 w-fit cursor-pointer items-center gap-2.5 text-[15px] text-gray-700">
          <input type="checkbox" checked={visible} onChange={(e) => setVisible(e.target.checked)} className="h-5 w-5 accent-brand" />
          Show passwords
        </label>
        <Button type="submit" size="lg" className="w-full" isLoading={busy}>Change password</Button>
      </form>
    </div>
  );
}
