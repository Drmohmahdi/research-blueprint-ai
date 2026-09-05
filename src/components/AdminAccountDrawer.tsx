import React from 'react';
import { Card } from '../design-system/components/Card';
import { Button } from '../design-system/components/Button';
import type { AdminOrgDetail, AdminUserDetail } from '../utils/apiAdmin';

export const AdminUserDetailCard: React.FC<{
  language: 'ar' | 'en';
  detail: AdminUserDetail;
  onClose: () => void;
  onRevokeSessions?: () => void;
  revoking?: boolean;
}> = ({ language, detail, onClose, onRevokeSessions, revoking }) => {
  const isAr = language === 'ar';
  return (
    <Card className="p-5 space-y-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="text-h3 m-0 text-ink">{isAr ? 'تفاصيل الحساب' : 'Account 360'}</h3>
          <p className="text-caption m-0 mt-1 text-[var(--ds-text-muted)]">
            {detail.username} · {detail.role} · {detail.account_status}
          </p>
        </div>
        <Button type="button" size="sm" variant="ghost" onClick={onClose}>{isAr ? 'إغلاق' : 'Close'}</Button>
      </div>
      <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-caption m-0">
        <div><dt className="text-[var(--ds-text-muted)]">{isAr ? 'البريد' : 'Email'}</dt><dd className="m-0 font-bold" dir="ltr">{detail.email}</dd></div>
        <div><dt className="text-[var(--ds-text-muted)]">{isAr ? 'آخر دخول' : 'Last login'}</dt><dd className="m-0 font-bold">{detail.last_login_at ? new Date(detail.last_login_at).toLocaleString() : '—'}</dd></div>
        <div><dt className="text-[var(--ds-text-muted)]">{isAr ? 'الجلسات' : 'Sessions'}</dt><dd className="m-0 font-bold ds-numeric">{detail.session_count}</dd></div>
        <div><dt className="text-[var(--ds-text-muted)]">{isAr ? 'توثيق البريد' : 'Verified'}</dt><dd className="m-0 font-bold">{detail.email_verified ? (isAr ? 'نعم' : 'Yes') : (isAr ? 'لا' : 'No')}</dd></div>
      </dl>
      <div>
        <h4 className="text-h4 m-0 mb-2">{isAr ? 'العضويات والباقات' : 'Memberships & plans'}</h4>
        <ul className="m-0 p-0 space-y-2 list-none">
          {detail.memberships.map((row) => (
            <li key={row.organization_id} className="rounded-xl border border-[var(--ds-border-subtle)] px-3 py-2 text-caption">
              <span className="font-bold text-ink">{row.organization_name}</span>
              {' · '}{row.role} · {row.status} · {row.plan_code || '—'}
            </li>
          ))}
        </ul>
      </div>
      {detail.recent_actions.length > 0 && (
        <div>
          <h4 className="text-h4 m-0 mb-2">{isAr ? 'آخر النشاط' : 'Recent activity'}</h4>
          <ul className="m-0 p-0 space-y-1 list-none text-caption">
            {detail.recent_actions.slice(0, 8).map((row) => (
              <li key={row.id}>{row.action} · {row.timestamp ? new Date(row.timestamp).toLocaleString() : ''}</li>
            ))}
          </ul>
        </div>
      )}
      {onRevokeSessions && (
        <Button type="button" size="sm" variant="outline" loading={revoking} onClick={onRevokeSessions}>
          {isAr ? 'إبطال الجلسات' : 'Revoke sessions'}
        </Button>
      )}
    </Card>
  );
};

const ADMIN_PLAN_CODES = ['FREE', 'STARTER', 'PROFESSIONAL', 'INSTITUTIONAL'] as const;

export const AdminOrgDetailCard: React.FC<{
  language: 'ar' | 'en';
  detail: AdminOrgDetail;
  onClose: () => void;
  onChangePlan?: (planCode: string) => void;
  changingPlan?: boolean;
}> = ({ language, detail, onClose, onChangePlan, changingPlan }) => {
  const isAr = language === 'ar';
  const [planCode, setPlanCode] = React.useState(detail.plan_code || 'FREE');
  React.useEffect(() => {
    setPlanCode(detail.plan_code || 'FREE');
  }, [detail.plan_code, detail.id]);
  return (
    <Card className="p-5 space-y-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="text-h3 m-0 text-ink">{isAr ? 'تفاصيل المستأجر' : 'Tenant 360'}</h3>
          <p className="text-caption m-0 mt-1 text-[var(--ds-text-muted)]">
            {detail.name} · {detail.plan_code || '—'} · {detail.subscription_status || '—'}
          </p>
        </div>
        <Button type="button" size="sm" variant="ghost" onClick={onClose}>{isAr ? 'إغلاق' : 'Close'}</Button>
      </div>
      <dl className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-caption m-0">
        <div><dt className="text-[var(--ds-text-muted)]">{isAr ? 'مشاريع' : 'Projects'}</dt><dd className="m-0 font-bold ds-numeric">{detail.usage.projects}</dd></div>
        <div><dt className="text-[var(--ds-text-muted)]">{isAr ? 'أعضاء' : 'Members'}</dt><dd className="m-0 font-bold ds-numeric">{detail.usage.members}</dd></div>
        <div><dt className="text-[var(--ds-text-muted)]">{isAr ? 'ملفات' : 'Files'}</dt><dd className="m-0 font-bold ds-numeric">{detail.usage.uploaded_files}</dd></div>
        <div><dt className="text-[var(--ds-text-muted)]">{isAr ? 'تشغيلات AI' : 'AI runs'}</dt><dd className="m-0 font-bold ds-numeric">{detail.usage.ai_runs}</dd></div>
      </dl>
      <p className="text-caption m-0 text-[var(--ds-text-muted)]">
        {isAr ? 'دورة الفوترة' : 'Billing cycle'}: {detail.billing_interval || '—'}
        {detail.current_period_end ? ` · ${isAr ? 'تنتهي' : 'ends'} ${detail.current_period_end}` : ''}
      </p>
      {onChangePlan && (
        <div className="flex flex-col sm:flex-row gap-2 items-start sm:items-center">
          <select
            value={planCode}
            onChange={(event) => setPlanCode(event.target.value)}
            className="bg-[var(--ds-surface-secondary)] border border-[var(--ds-border-subtle)] rounded-xl px-3 py-2 text-xs font-bold"
          >
            {ADMIN_PLAN_CODES.map((code) => (
              <option key={code} value={code}>{code}</option>
            ))}
          </select>
          <Button
            type="button"
            size="sm"
            variant="outline"
            loading={changingPlan}
            disabled={!planCode || planCode === (detail.plan_code || 'FREE')}
            onClick={() => onChangePlan(planCode)}
          >
            {isAr ? 'تغيير الباقة' : 'Change plan'}
          </Button>
        </div>
      )}
      <div>
        <h4 className="text-h4 m-0 mb-2">{isAr ? 'الأعضاء' : 'Members'}</h4>
        <ul className="m-0 p-0 space-y-2 list-none">
          {detail.members.map((row) => (
            <li key={row.membership_id} className="rounded-xl border border-[var(--ds-border-subtle)] px-3 py-2 text-caption">
              <span className="font-bold">{row.username}</span> · {row.role} · {row.status}
            </li>
          ))}
        </ul>
      </div>
      {(detail.pending_invitations || []).length > 0 && (
        <div>
          <h4 className="text-h4 m-0 mb-2">{isAr ? 'دعوات معلّقة' : 'Pending invitations'}</h4>
          <ul className="m-0 p-0 space-y-2 list-none">
            {(detail.pending_invitations || []).map((row) => (
              <li key={row.id} className="rounded-xl border border-[var(--ds-border-subtle)] px-3 py-2 text-caption">
                <span className="font-bold" dir="ltr">{row.email}</span> · {row.role}
              </li>
            ))}
          </ul>
        </div>
      )}
    </Card>
  );
};
