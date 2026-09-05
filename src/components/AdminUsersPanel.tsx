import React, { useEffect, useState } from 'react';
import { Card } from '../design-system/components/Card';
import { Button } from '../design-system/components/Button';
import { apiGetAdminUser, apiListAdminUsers, apiRevokeUserSessions, apiUpdateUserAccountStatus, type AdminUser, type AdminUserDetail } from '../utils/apiAdmin';
import { AdminUserDetailCard } from './AdminAccountDrawer';

const PLATFORM_ADMIN_ROLES = new Set(['SYSTEMADMIN', 'ADMIN', 'SUPERADMIN', 'DEVELOPER']);

function downloadCsv(filename: string, rows: Record<string, string>[]) {
  if (rows.length === 0) return;
  const headers = Object.keys(rows[0]);
  const escape = (value: string) => `"${String(value).replace(/"/g, '""')}"`;
  const body = [headers.join(','), ...rows.map((row) => headers.map((key) => escape(row[key] ?? '')).join(','))].join('\n');
  const blob = new Blob([`\ufeff${body}`], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

export const AdminUsersPanel: React.FC<{ language: 'ar' | 'en' }> = ({ language }) => {
  const isAr = language === 'ar';
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [savingId, setSavingId] = useState<string | null>(null);
  const [detail, setDetail] = useState<AdminUserDetail | null>(null);
  const [detailError, setDetailError] = useState('');
  const [revoking, setRevoking] = useState(false);

  const load = async () => {
    setLoading(true);
    setError('');
    const rows = await apiListAdminUsers({
      q: query.trim() || undefined,
      account_status: statusFilter || undefined,
    });
    if (!rows) setError(isAr ? 'تعذر تحميل المستخدمين. تحقق من صلاحية الإدارة.' : 'Could not load users. Check admin permission.');
    setUsers(rows || []);
    setLoading(false);
  };

  useEffect(() => { void load(); }, []);

  const changeStatus = async (user: AdminUser, next: 'ACTIVE' | 'DISABLED') => {
    const confirmed = window.confirm(
      next === 'DISABLED'
        ? (isAr ? `تعطيل الحساب ${user.username} وإبطال جلساته؟` : `Disable ${user.username} and revoke their sessions?`)
        : (isAr ? `إعادة تفعيل الحساب ${user.username}؟` : `Re-enable ${user.username}?`),
    );
    if (!confirmed) return;
    setSavingId(user.id);
    setMessage('');
    setError('');
    const result = await apiUpdateUserAccountStatus(user.id, next);
    if (result?.ok) {
      setMessage(isAr ? 'تم تحديث حالة الحساب.' : 'Account status updated.');
      await load();
    } else {
      setError(isAr ? 'تعذر تغيير الحالة. لا يمكن تعطيل مدير منصة آخر أو حسابك.' : 'Could not change status. Another platform admin or your own account cannot be disabled.');
    }
    setSavingId(null);
  };

  const openDetail = async (user: AdminUser) => {
    setDetailError('');
    const row = await apiGetAdminUser(user.id);
    if (!row) setDetailError(isAr ? 'تعذر تحميل تفاصيل الحساب.' : 'Could not load account details.');
    setDetail(row);
  };

  const revokeSessions = async () => {
    if (!detail) return;
    if (!window.confirm(isAr ? `إبطال كل جلسات ${detail.username}؟` : `Revoke all sessions for ${detail.username}?`)) return;
    setRevoking(true);
    const result = await apiRevokeUserSessions(detail.id);
    if (result?.ok) {
      setMessage(isAr ? 'أُبطلت الجلسات.' : 'Sessions revoked.');
      await openDetail(detail);
    } else {
      setError(isAr ? 'تعذر إبطال الجلسات.' : 'Could not revoke sessions.');
    }
    setRevoking(false);
  };

  return (
    <div className="space-y-4">
      <p className="text-caption text-[var(--ds-text-muted)] m-0 font-semibold">
        {isAr
          ? 'قائمة حسابات المنصة من الخادم. التعطيل يبطل الجلسات ولا يحذف البيانات البحثية. لا يُعطَّل مدير منصة آخر من هنا.'
          : 'Platform accounts from the server. Disable revokes sessions and does not delete research data. Another platform admin cannot be disabled here.'}
      </p>
      <div className="flex flex-col sm:flex-row gap-2">
        <input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder={isAr ? 'بحث بالاسم أو البريد أو الدور' : 'Search username, email, or role'}
          className="flex-1 bg-[var(--ds-surface-secondary)] border border-[var(--ds-border-subtle)] rounded-xl px-3.5 py-2.5 text-xs text-ink"
        />
        <select
          value={statusFilter}
          onChange={(event) => setStatusFilter(event.target.value)}
          className="bg-[var(--ds-surface-secondary)] border border-[var(--ds-border-subtle)] rounded-xl px-3 py-2 text-xs font-bold"
        >
          <option value="">{isAr ? 'كل الحالات' : 'All statuses'}</option>
          <option value="ACTIVE">{isAr ? 'نشط' : 'Active'}</option>
          <option value="DISABLED">{isAr ? 'معطّل' : 'Disabled'}</option>
        </select>
        <Button type="button" size="sm" onClick={() => void load()}>{isAr ? 'تصفية' : 'Filter'}</Button>
        <Button
          type="button"
          size="sm"
          variant="outline"
          disabled={users.length === 0}
          onClick={() => downloadCsv('baseerah-users.csv', users.map((user) => ({
            username: user.username,
            email: user.email,
            role: user.role,
            account_status: user.account_status,
            email_verified: user.email_verified ? 'yes' : 'no',
            created_at: user.created_at,
          })))}
        >
          {isAr ? 'تصدير CSV' : 'Export CSV'}
        </Button>
      </div>
      {error && <p role="alert" className="text-caption font-bold text-[var(--ds-danger)] m-0">{error}</p>}
      {detailError && <p role="alert" className="text-caption font-bold text-[var(--ds-danger)] m-0">{detailError}</p>}
      {message && <p role="status" className="text-caption font-bold text-[var(--ds-success)] m-0">{message}</p>}
      {detail && (
        <AdminUserDetailCard
          language={language}
          detail={detail}
          onClose={() => setDetail(null)}
          onRevokeSessions={PLATFORM_ADMIN_ROLES.has((detail.role || '').toUpperCase()) ? undefined : () => void revokeSessions()}
          revoking={revoking}
        />
      )}
      {loading ? (
        <p className="text-caption font-bold text-[var(--ds-text-muted)]">{isAr ? 'جارِ التحميل...' : 'Loading...'}</p>
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-start text-xs">
              <thead>
                <tr className="bg-[var(--ds-surface-secondary)] text-[var(--ds-text-muted)]">
                  <th className="px-4 py-3">{isAr ? 'المستخدم' : 'User'}</th>
                  <th className="px-4 py-3">{isAr ? 'الدور' : 'Role'}</th>
                  <th className="px-4 py-3">{isAr ? 'توثيق البريد' : 'Verified'}</th>
                  <th className="px-4 py-3">{isAr ? 'الحالة' : 'Status'}</th>
                  <th className="px-4 py-3">{isAr ? 'إجراء' : 'Action'}</th>
                </tr>
              </thead>
              <tbody>
                {users.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-6 text-[var(--ds-text-muted)]">
                      {isAr ? 'لا نتائج.' : 'No results.'}
                    </td>
                  </tr>
                ) : users.map((user) => (
                  <tr key={user.id} className="border-t border-[var(--ds-border-subtle)]">
                    <td className="px-4 py-3">
                      <div className="font-bold text-ink">{user.username}</div>
                      <div className="text-caption text-[var(--ds-text-muted)]" dir="ltr">{user.email}</div>
                    </td>
                    <td className="px-4 py-3 font-semibold">{user.role}</td>
                    <td className="px-4 py-3">{user.email_verified ? (isAr ? 'موثّق' : 'Verified') : (isAr ? 'غير موثّق' : 'Unverified')}</td>
                    <td className="px-4 py-3">{user.account_status}</td>
                    <td className="px-4 py-3 flex flex-wrap gap-2">
                      <Button type="button" size="sm" variant="outline" onClick={() => void openDetail(user)}>
                        {isAr ? 'تفاصيل' : 'Details'}
                      </Button>
                      {PLATFORM_ADMIN_ROLES.has((user.role || '').toUpperCase()) ? (
                        <span className="text-caption text-[var(--ds-text-muted)]">{isAr ? 'محمي' : 'Protected'}</span>
                      ) : user.account_status === 'DISABLED' ? (
                        <Button type="button" size="sm" variant="outline" loading={savingId === user.id} onClick={() => void changeStatus(user, 'ACTIVE')}>
                          {isAr ? 'تفعيل' : 'Enable'}
                        </Button>
                      ) : (
                        <Button type="button" size="sm" variant="ghost" loading={savingId === user.id} onClick={() => void changeStatus(user, 'DISABLED')}>
                          {isAr ? 'تعطيل' : 'Disable'}
                        </Button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </div>
  );
};
