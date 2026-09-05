import React, { useCallback, useEffect, useState } from 'react';
import { apiListSessions, apiRevokeOtherSessions, apiRevokeSession, type AuthSession } from '../../utils/apiAuth';
import { Button } from '../../design-system/components/Button';
import { Shield } from 'lucide-react';

interface AccountSessionsCardProps {
  language: 'ar' | 'en';
}

export const AccountSessionsCard: React.FC<AccountSessionsCardProps> = ({ language }) => {
  const [sessions, setSessions] = useState<AuthSession[]>([]);
  const [loading, setLoading] = useState(true);
  const [working, setWorking] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    const list = await apiListSessions();
    if (!list) setError(language === 'ar' ? 'تعذر تحميل الجلسات.' : 'Could not load sessions.');
    setSessions(list || []);
    setLoading(false);
  }, [language]);

  useEffect(() => {
    void load();
  }, [load]);

  const revokeOthers = async () => {
    if (working) return;
    const confirmed = window.confirm(
      language === 'ar'
        ? 'سيتم إنهاء كل الجلسات الأخرى. تبقى هذه الجلسة فقط.'
        : 'All other sessions will end. This session stays signed in.',
    );
    if (!confirmed) return;
    setWorking(true);
    setMessage('');
    setError('');
    const result = await apiRevokeOtherSessions();
    setWorking(false);
    if (!result) {
      setError(language === 'ar' ? 'تعذر إنهاء الجلسات الأخرى.' : 'Could not revoke other sessions.');
      return;
    }
    setMessage(language === 'ar' ? `أُنهيت ${result.revoked} جلسة أخرى.` : `Ended ${result.revoked} other session(s).`);
    await load();
  };

  const revokeOne = async (sessionId: string) => {
    if (working) return;
    setWorking(true);
    setMessage('');
    setError('');
    const ok = await apiRevokeSession(sessionId);
    setWorking(false);
    if (!ok) {
      setError(language === 'ar' ? 'تعذر إنهاء هذه الجلسة.' : 'Could not revoke this session.');
      return;
    }
    setMessage(language === 'ar' ? 'أُنهيت الجلسة.' : 'Session ended.');
    await load();
  };

  return (
    <section className="mt-8 pt-6 border-t border-[var(--ds-border-subtle)] space-y-3">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="text-h4 m-0 flex items-center gap-2 text-ink">
            <Shield size={16} className="text-[var(--ds-primary)]" />
            {language === 'ar' ? 'جلسات الدخول' : 'Sign-in sessions'}
          </h3>
          <p className="text-caption text-[var(--ds-text-muted)] m-0 mt-1">
            {language === 'ar'
              ? 'بدون عرض رمز الجلسة. يمكنك إنهاء الجلسات الأخرى إن فُتح الحساب من جهاز آخر.'
              : 'Session tokens are not shown. End other sessions if this account was opened on another device.'}
          </p>
        </div>
        {sessions.some((row) => !row.is_current) && (
          <Button type="button" size="sm" variant="outline" loading={working} onClick={() => void revokeOthers()}>
            {language === 'ar' ? 'إنهاء الجلسات الأخرى' : 'End other sessions'}
          </Button>
        )}
      </div>
      {error && <p role="alert" className="text-caption font-bold text-[var(--ds-danger)] m-0">{error}</p>}
      {message && <p className="text-caption font-bold text-[var(--ds-success)] m-0">{message}</p>}
      {loading ? (
        <p className="text-caption text-[var(--ds-text-muted)] m-0">{language === 'ar' ? 'جاري التحميل...' : 'Loading...'}</p>
      ) : (
        <ul className="m-0 p-0 list-none space-y-2">
          {sessions.map((row) => (
            <li key={row.id} className="rounded-xl border border-[var(--ds-border-subtle)] px-3 py-2 flex items-center justify-between gap-3">
              <div>
                <div className="text-caption font-bold text-ink">
                  {row.is_current
                    ? (language === 'ar' ? 'هذه الجلسة' : 'This session')
                    : (language === 'ar' ? 'جلسة أخرى' : 'Other session')}
                </div>
                <div className="text-caption text-[var(--ds-text-muted)]">
                  {language === 'ar' ? 'تنتهي' : 'Expires'} {row.expires_at ? new Date(row.expires_at).toLocaleString() : '—'}
                </div>
              </div>
              {!row.is_current && (
                <Button type="button" size="sm" variant="ghost" disabled={working} onClick={() => void revokeOne(row.id)}>
                  {language === 'ar' ? 'إنهاء' : 'End'}
                </Button>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
};
