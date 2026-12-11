'use client';

import { useState } from 'react';
import { authService } from '@/services/auth.service';
import { useAuth } from '@/context/AuthContext';
import { useFlash } from '@/context/FlashContext';
import { ROLE_LABEL } from '@/lib/utils';
import { Button, Card, Field, PageHeader } from '@/components/ui';

export default function AccountPage() {
  const { user, refresh } = useAuth();
  const flash = useFlash();
  const [cur, setCur] = useState('');
  const [next, setNext] = useState('');
  const [again, setAgain] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (next !== again) return setError('The new passwords do not match.');
    setBusy(true);
    try {
      await authService.changePassword(cur, next);
      flash.ok('Password changed');
      setCur(''); setNext(''); setAgain('');
      refresh();
    } catch (err) { setError((err as Error).message); } finally { setBusy(false); }
  };

  return (
    <>
      <PageHeader title="My account" />
      <div className="grid max-w-4xl gap-4 md:grid-cols-2">
        <Card title="Profile">
          <dl className="space-y-3 text-sm">
            <div><dt className="label">Name</dt><dd className="font-semibold">{user?.name}</dd></div>
            <div><dt className="label">Role</dt><dd>{user && ROLE_LABEL[user.role]}</dd></div>
            {user?.email && <div><dt className="label">Email</dt><dd>{user.email}</dd></div>}
            {user?.phone && <div><dt className="label">Mobile</dt><dd className="num">{user.phone}</dd></div>}
          </dl>
        </Card>
        <Card title="Change password">
          <form onSubmit={save} className="space-y-4">
            <Field label="Current password"><input className="input" type="password" value={cur} onChange={(e) => setCur(e.target.value)} autoComplete="current-password" required /></Field>
            <Field label="New password" hint="At least 6 characters"><input className="input" type="password" value={next} onChange={(e) => setNext(e.target.value)} autoComplete="new-password" required minLength={6} /></Field>
            <Field label="Repeat new password"><input className="input" type="password" value={again} onChange={(e) => setAgain(e.target.value)} autoComplete="new-password" required /></Field>
            {error && <p role="alert" className="rounded-lg bg-blood-50 p-3 text-sm text-blood">{error}</p>}
            <Button loading={busy}>Update password</Button>
          </form>
        </Card>
      </div>
    </>
  );
}
