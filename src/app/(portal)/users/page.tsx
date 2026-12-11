'use client';

import { useCallback, useEffect, useState } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { userService, UserBody } from '@/services/user.service';
import { useAuth } from '@/context/AuthContext';
import { useFlash } from '@/context/FlashContext';
import { fmtDateTime, ROLE_LABEL } from '@/lib/utils';
import type { Role, User } from '@/types';
import { Badge, Button, ConfirmDialog, ErrorBox, Field, Modal, PageHeader, PageLoader } from '@/components/ui';

const ROLES: Role[] = ['admin', 'receptionist', 'technician', 'doctor', 'patient'];
const blank = { name: '', email: '', phone: '', role: 'technician' as Role, designation: '', registrationNo: '', password: '', isActive: true };

export default function UsersPage() {
  const { user: me } = useAuth();
  const flash = useFlash();
  const [users, setUsers] = useState<User[] | null>(null);
  const [error, setError] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<User | null>(null);
  const [f, setF] = useState(blank);
  const [busy, setBusy] = useState(false);
  const [toDelete, setToDelete] = useState<User | null>(null);

  const load = useCallback(async () => {
    try { setUsers(await userService.list({ role: (roleFilter || undefined) as Role | undefined })); setError(''); } catch (e) { setError((e as Error).message); }
  }, [roleFilter]);
  useEffect(() => { load(); }, [load]);

  const openEditor = (u: User | null) => {
    setEditing(u);
    setF(u ? { name: u.name, email: u.email || '', phone: u.phone || '', role: u.role, designation: u.designation || '', registrationNo: u.registrationNo || '', password: '', isActive: u.isActive } : blank);
    setOpen(true);
  };

  const save = async () => {
    setBusy(true);
    try {
      const body: UserBody = { name: f.name, email: f.email, phone: f.phone, role: f.role, designation: f.designation, registrationNo: f.registrationNo, isActive: f.isActive };
      if (f.password) body.password = f.password;
      if (editing) await userService.update(editing._id, body); else await userService.create({ ...body, password: f.password });
      flash.ok(editing ? 'User updated' : 'User created');
      setOpen(false); load();
    } catch (e) { flash.fail((e as Error).message); } finally { setBusy(false); }
  };

  if (error) return <ErrorBox message={error} retry={load} />;
  if (!users) return <PageLoader />;

  return (
    <>
      <PageHeader title="Staff and users" subtitle="Create logins for the lab team and control who can sign in." actions={<><select className="input w-auto" value={roleFilter} onChange={(e) => setRoleFilter(e.target.value)} aria-label="Filter by role"><option value="">All roles</option>{ROLES.map((r) => <option key={r} value={r}>{ROLE_LABEL[r]}</option>)}</select><Button onClick={() => openEditor(null)}><Plus className="h-4 w-4" /> Add user</Button></>} />
      <div className="card overflow-x-auto">
        <table className="tbl min-w-[720px]">
          <thead><tr><th>Name</th><th>Role</th><th>Login</th><th>Last login</th><th>Status</th><th /></tr></thead>
          <tbody>
            {users.map((u) => (
              <tr key={u._id}>
                <td><p className="font-semibold">{u.name}</p>{u.designation && <p className="text-xs text-muted">{u.designation}</p>}</td>
                <td><Badge tone={u.role === 'admin' ? 'teal' : 'slate'}>{ROLE_LABEL[u.role]}</Badge></td>
                <td className="text-sm">{u.email || '-'}<br /><span className="num text-xs text-muted">{u.phone}</span></td>
                <td className="text-muted">{u.lastLoginAt ? fmtDateTime(u.lastLoginAt) : 'Never'}</td>
                <td>{u.isActive ? <Badge tone="green">Active</Badge> : <Badge tone="red">Disabled</Badge>}</td>
                <td className="text-right">
                  <div className="flex justify-end gap-1">
                    <button className="btn btn-ghost btn-sm" onClick={() => openEditor(u)}><Pencil className="h-3.5 w-3.5" /> Edit</button>
                    {u._id !== me?._id && <button aria-label={`Delete ${u.name}`} title="Delete user" className="rounded-lg p-2 text-muted transition hover:bg-blood-50 hover:text-blood" onClick={() => setToDelete(u)}><Trash2 className="h-4 w-4" /></button>}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <ConfirmDialog
        open={!!toDelete}
        onClose={() => setToDelete(null)}
        title="Delete this user?"
        loading={busy}
        onConfirm={async () => {
          if (!toDelete) return;
          setBusy(true);
          try { await userService.remove(toDelete._id); flash.ok('User deleted'); setToDelete(null); load(); } catch (e) { flash.fail((e as Error).message); } finally { setBusy(false); }
        }}
      >
        <p><span className="font-semibold text-ink">{toDelete?.name}</span> will no longer be able to sign in.{toDelete?.role === 'patient' ? ' Only the portal login is removed, the patient record and reports stay.' : ' Their past work stays in orders and the audit log with their name.'} To pause access instead, untick "Account is active".</p>
      </ConfirmDialog>
      <Modal open={open} onClose={() => setOpen(false)} title={editing ? 'Edit user' : 'Add user'}>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Full name" className="sm:col-span-2"><input className="input" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></Field>
          <Field label="Email"><input className="input" type="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></Field>
          <Field label="Mobile"><input className="input num" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} /></Field>
          <Field label="Role"><select className="input" value={f.role} disabled={editing?._id === me?._id} onChange={(e) => setF({ ...f, role: e.target.value as Role })}>{ROLES.map((r) => <option key={r} value={r}>{ROLE_LABEL[r]}</option>)}</select></Field>
          <Field label="Designation"><input className="input" value={f.designation} onChange={(e) => setF({ ...f, designation: e.target.value })} /></Field>
          {f.role === 'doctor' && <Field label="Registration number (printed on reports)" className="sm:col-span-2"><input className="input" value={f.registrationNo} onChange={(e) => setF({ ...f, registrationNo: e.target.value })} /></Field>}
          <Field label={editing ? 'New password (leave empty to keep)' : 'Password'} hint="At least 6 characters. The user is asked to change it after login."><input className="input" type="text" value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} autoComplete="new-password" /></Field>
          <label className="flex items-center gap-2 self-end pb-2 text-sm font-medium"><input type="checkbox" checked={f.isActive} disabled={editing?._id === me?._id} onChange={(e) => setF({ ...f, isActive: e.target.checked })} /> Account is active</label>
        </div>
        <div className="mt-5 flex justify-end gap-2"><Button variant="secondary" onClick={() => setOpen(false)}>Close</Button><Button loading={busy} onClick={save}>Save user</Button></div>
      </Modal>
    </>
  );
}
