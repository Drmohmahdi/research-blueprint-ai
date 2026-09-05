import React, { useEffect, useState } from 'react';
import { Card } from '../design-system/components/Card';
import { Button } from '../design-system/components/Button';
import { apiChangeAdminOrganizationPlan, apiGetAdminOrganization, apiListAdminOrganizations, apiUpdateOrganizationStatus, type AdminOrgDetail, type AdminOrganization } from '../utils/apiAdmin';
import { AdminOrgDetailCard } from './AdminAccountDrawer';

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

export const AdminOrgsPanel: React.FC<{ language: 'ar' | 'en' }> = ({ language }) => {
  const isAr = language === 'ar';
  const [orgs, setOrgs] = useState<AdminOrganization[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [savingId, setSavingId] = useState<string | null>(null);
  const [detail, setDetail] = useState<AdminOrgDetail | null>(null);
  const [detailError, setDetailError] = useState('');
  const [changingPlan, setChangingPlan] = useState(false);

  const load = async () => {
    setLoading(true);
    setError('');
    const rows = await apiListAdminOrganizations({
      q: query.trim() || undefined,
      status: statusFilter || undefined,
    });
    if (!rows) setError(isAr ? 'تعذر تحميل المستأجرين. تحقق من صلاحية الإدارة.' : 'Could not load tenants. Check admin permission.');
    setOrgs(rows || []);
    setLoading(false);
  };

  useEffect(() => { void load(); }, []);

  const changeStatus = async (org: AdminOrganization, next: 'ACTIVE' | 'SUSPENDED') => {
    const confirmed = window.confirm(
      next === 'SUSPENDED'
        ? (isAr ? `تعليق المؤسسة ${org.name}؟ الأعضاء لن يدخلوا مساحة العمل حتى تُعاد.` : `Suspend ${org.name}? Members cannot use this workspace until it is restored.`)
        : (isAr ? `إعادة تفعيل المؤسسة ${org.name}؟` : `Restore ${org.name}?`),
    );
    if (!confirmed) return;
    setSavingId(org.id);
    setMessage('');
    setError('');
    const result = await apiUpdateOrganizationStatus(org.id, next);
    if (result?.ok) {
      setMessage(isAr ? 'تم تحديث حالة المؤسسة.' : 'Organization status updated.');
      await load();
    } else {
      setError(isAr ? 'تعذر تغيير الحالة. لا يمكن تعليق المؤسسة التي تعمل منها الآن.' : 'Could not change status. The organization you are currently using cannot be suspended.');
    }
    setSavingId(null);
  };

  const openDetail = async (org: AdminOrganization) => {
    setDetailError('');
    const row = await apiGetAdminOrganization(org.id);
    if (!row) setDetailError(isAr ? 'تعذر تحميل تفاصيل المؤسسة.' : 'Could not load tenant details.');
    setDetail(row);
  };

  const changePlan = async (planCode: string) => {
    if (!detail) return;
    const confirmed = window.confirm(
      isAr
        ? `تغيير باقة ${detail.name} إلى ${planCode}؟ هذا يتجاوز اشتراك المالك ولا يمر عبر بوابة دفع.`
        : `Change ${detail.name} to ${planCode}? This overrides the owner’s subscription and does not charge a payment provider.`,
    );
    if (!confirmed) return;
    setChangingPlan(true);
    setMessage('');
    setError('');
    const result = await apiChangeAdminOrganizationPlan(detail.id, planCode);
    if (result?.ok) {
      setMessage(isAr ? 'تم تحديث باقة المؤسسة.' : 'Organization plan updated.');
      const refreshed = await apiGetAdminOrganization(detail.id);
      if (refreshed) setDetail(refreshed);
      await load();
    } else {
      setError(isAr ? 'تعذر تغيير الباقة. لا يمكن تغيير باقة المؤسسة التي تعمل منها الآن.' : 'Could not change plan. The organization you are currently using cannot be changed here.');
    }
    setChangingPlan(false);
  };

  return (
    <div className="space-y-4">
      <p className="text-caption text-[var(--ds-text-muted)] m-0 font-semibold">
        {isAr
          ? 'دليل مستأجري المنصة من الخادم. التعليق يمنع الدخول إلى مساحة العمل ولا يحذف البيانات البحثية.'
          : 'Platform tenants from the server. Suspend blocks workspace access and does not delete research data.'}
      </p>
      <div className="flex flex-col sm:flex-row gap-2">
        <input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder={isAr ? 'بحث بالاسم أو المعرّف أو النوع' : 'Search name, slug, or type'}
          className="flex-1 bg-[var(--ds-surface-secondary)] border border-[var(--ds-border-subtle)] rounded-xl px-3.5 py-2.5 text-xs text-ink"
        />
        <select
          value={statusFilter}
          onChange={(event) => setStatusFilter(event.target.value)}
          className="bg-[var(--ds-surface-secondary)] border border-[var(--ds-border-subtle)] rounded-xl px-3 py-2 text-xs font-bold"
        >
          <option value="">{isAr ? 'كل الحالات' : 'All statuses'}</option>
          <option value="ACTIVE">{isAr ? 'نشط' : 'Active'}</option>
          <option value="SUSPENDED">{isAr ? 'معلّق' : 'Suspended'}</option>
        </select>
        <Button type="button" size="sm" onClick={() => void load()}>{isAr ? 'تصفية' : 'Filter'}</Button>
        <Button
          type="button"
          size="sm"
          variant="outline"
          disabled={orgs.length === 0}
          onClick={() => downloadCsv('baseerah-organizations.csv', orgs.map((org) => ({
            name: org.name,
            slug: org.slug,
            type: org.organization_type,
            status: org.status,
            members: String(org.member_count),
            plan: org.plan_code || '',
            subscription: org.subscription_status || '',
          })))}
        >
          {isAr ? 'تصدير CSV' : 'Export CSV'}
        </Button>
      </div>
      {error && <p role="alert" className="text-caption font-bold text-[var(--ds-danger)] m-0">{error}</p>}
      {detailError && <p role="alert" className="text-caption font-bold text-[var(--ds-danger)] m-0">{detailError}</p>}
      {message && <p role="status" className="text-caption font-bold text-[var(--ds-success)] m-0">{message}</p>}
      {detail && (
        <AdminOrgDetailCard
          language={language}
          detail={detail}
          onClose={() => setDetail(null)}
          onChangePlan={changePlan}
          changingPlan={changingPlan}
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
                  <th className="px-4 py-3">{isAr ? 'المؤسسة' : 'Organization'}</th>
                  <th className="px-4 py-3">{isAr ? 'النوع' : 'Type'}</th>
                  <th className="px-4 py-3">{isAr ? 'الباقة' : 'Plan'}</th>
                  <th className="px-4 py-3">{isAr ? 'الأعضاء' : 'Members'}</th>
                  <th className="px-4 py-3">{isAr ? 'الحالة' : 'Status'}</th>
                  <th className="px-4 py-3">{isAr ? 'إجراء' : 'Action'}</th>
                </tr>
              </thead>
              <tbody>
                {orgs.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-6 text-[var(--ds-text-muted)]">
                      {isAr ? 'لا نتائج.' : 'No results.'}
                    </td>
                  </tr>
                ) : orgs.map((org) => (
                  <tr key={org.id} className="border-t border-[var(--ds-border-subtle)]">
                    <td className="px-4 py-3">
                      <div className="font-bold text-ink">{org.name}</div>
                      <div className="text-caption text-[var(--ds-text-muted)]" dir="ltr">{org.slug}</div>
                    </td>
                    <td className="px-4 py-3 font-semibold">{org.organization_type}</td>
                    <td className="px-4 py-3">{org.plan_code || '—'}</td>
                    <td className="px-4 py-3 ds-numeric">{org.member_count}</td>
                    <td className="px-4 py-3">{org.status}</td>
                    <td className="px-4 py-3 flex flex-wrap gap-2">
                      <Button type="button" size="sm" variant="outline" onClick={() => void openDetail(org)}>
                        {isAr ? 'تفاصيل' : 'Details'}
                      </Button>
                      {org.status === 'SUSPENDED' ? (
                        <Button type="button" size="sm" variant="outline" loading={savingId === org.id} onClick={() => void changeStatus(org, 'ACTIVE')}>
                          {isAr ? 'تفعيل' : 'Restore'}
                        </Button>
                      ) : (
                        <Button type="button" size="sm" variant="ghost" loading={savingId === org.id} onClick={() => void changeStatus(org, 'SUSPENDED')}>
                          {isAr ? 'تعليق' : 'Suspend'}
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
