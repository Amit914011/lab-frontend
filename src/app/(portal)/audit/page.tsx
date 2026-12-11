'use client';

import { useCallback, useEffect, useState } from 'react';
import { Search } from 'lucide-react';
import { auditService } from '@/services/audit.service';
import { useRealtime } from '@/hooks/useRealtime';
import { fmtDateTime, ROLE_LABEL } from '@/lib/utils';
import type { AuditEntry, Role } from '@/types';
import { EmptyState, ErrorBox, PageHeader, Pagination, Spinner } from '@/components/ui';

export default function AuditPage() {
  const [rows, setRows] = useState<AuditEntry[]>([]);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [search, setSearch] = useState('');
  const [debounced, setDebounced] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => { const t = setTimeout(() => { setDebounced(search); setPage(1); }, 300); return () => clearTimeout(t); }, [search]);

  const load = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    try { const r = await auditService.list({ search: debounced || undefined, page }); setRows(r.data); setPages(r.pages); setError(''); } catch (e) { setError((e as Error).message); } finally { setLoading(false); }
  }, [debounced, page]);
  useEffect(() => { load(); }, [load]);
  useRealtime(['order:updated', 'order:created'], () => load(true));

  return (
    <>
      <PageHeader title="Audit log" subtitle="Who did what and when. Entries cannot be edited or deleted from the app." />
      <div className="card overflow-hidden">
        <div className="border-b border-line p-3"><div className="relative max-w-md"><Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" /><input className="input pl-9" placeholder="Search by action or user" value={search} onChange={(e) => setSearch(e.target.value)} aria-label="Search audit log" /></div></div>
        {error && <div className="p-4"><ErrorBox message={error} /></div>}
        {loading ? <div className="flex h-40 items-center justify-center"><Spinner /></div> : rows.length === 0 ? <EmptyState title="No entries" /> : (
          <div className="overflow-x-auto">
            <table className="tbl min-w-[640px]">
              <thead><tr><th>Time</th><th>User</th><th>Action</th><th>Record</th></tr></thead>
              <tbody>
                {rows.map((a) => (
                  <tr key={a._id}>
                    <td className="num whitespace-nowrap text-muted">{fmtDateTime(a.createdAt)}</td>
                    <td><span className="font-medium">{a.userName || '-'}</span> <span className="text-xs text-muted">{a.role && ROLE_LABEL[a.role as Role]}</span></td>
                    <td className="num">{a.action}</td>
                    <td className="text-muted">{a.entity} <span className="num text-xs">{a.entityId?.slice(-6)}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <Pagination page={page} pages={pages} onChange={setPage} />
      </div>
    </>
  );
}
