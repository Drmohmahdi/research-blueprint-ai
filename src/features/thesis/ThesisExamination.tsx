import React, { useCallback, useEffect, useState } from 'react';

import { Card } from '../../design-system/components/Card';
import { Button } from '../../design-system/components/Button';
import { EmptyState } from '../../design-system/components/Feedback';
import { apiThesisAction } from '../../utils/api';

const field = 'mt-1 w-full rounded-xl border border-[var(--ds-border-default)] bg-[var(--ds-surface-secondary)] p-3 text-sm';
const box = 'rounded-xl bg-[var(--ds-surface-secondary)] p-3 text-sm';

type Labels = Record<string, [string, string]>;
const MILESTONES: Labels = {
  PROPOSAL_APPROVAL: ['اعتماد المقترح', 'Proposal approval'],
  CHAPTERS_APPROVED: ['اعتماد الفصول', 'Chapters approved'],
  PUBLICATION_REQUIREMENT: ['متطلب النشر', 'Publication requirement'],
};
const DECISIONS: Labels = {
  PASS: ['ناجح', 'Pass'],
  PASS_WITH_MINOR_CORRECTIONS: ['ناجح مع تصحيحات طفيفة', 'Pass with minor corrections'],
  MAJOR_CORRECTIONS: ['تصحيحات جوهرية', 'Major corrections'],
  REEXAMINATION: ['إعادة مناقشة', 'Re-examination'],
  FAIL: ['راسب', 'Fail'],
};
const ROLES: Labels = {
  CHAIR: ['رئيس اللجنة', 'Chair'], SUPERVISOR: ['مشرف', 'Supervisor'], CO_SUPERVISOR: ['مشرف مشارك', 'Co-supervisor'],
  INTERNAL_EXAMINER: ['مناقش داخلي', 'Internal examiner'], EXTERNAL_EXAMINER: ['مناقش خارجي', 'External examiner'], MEMBER: ['عضو', 'Member'],
};
const STATUSES: Labels = {
  APPROVED: ['معتمد', 'Approved'], INVITED: ['دُعي', 'Invited'], ACCEPTED: ['قبل الدعوة', 'Accepted'], DECLINED: ['اعتذر', 'Declined'],
  REVOKED: ['أُلغي', 'Revoked'], REPLACED: ['استُبدل', 'Replaced'], COMPLETED: ['قدّم تقريره', 'Report submitted'],
};
const VENUES: Labels = { IN_PERSON: ['حضوري', 'In person'], ONLINE: ['عن بُعد', 'Online'], HYBRID: ['مدمج', 'Hybrid'] };
const BLOCKERS: Labels = {
  CHAPTER_NOT_APPROVED: ['فصول غير معتمدة', 'Chapters not approved'],
  CHAPTER_SOURCE_STALE: ['فصول تغيّر مصدرها', 'Chapters with stale sources'],
  BLOCKING_FEEDBACK: ['ملاحظات مانعة مفتوحة', 'Open blocking feedback'],
  MILESTONE_INCOMPLETE: ['محطات غير مكتملة', 'Incomplete milestones'],
  PUBLICATION_REQUIREMENT: ['متطلب النشر لم يتحقق', 'Publication requirement not met'],
};

interface Assignment { id: string; committee_member_id: string; name: string | null; role: string; external: boolean; status: string }
interface Round {
  id: string; round_number: number; decision: string | null; defense_at: string | null; composition_gaps: string[];
  assignments: Assignment[]; sessions: Array<{ id: string; scheduled_at: string; venue_type: string }>;
}
interface Overview {
  can_final: boolean; is_admin: boolean; sees_examiners: boolean;
  readiness: { system_status: string; blockers: Array<{ code: string }> };
  milestones: Array<{ id: string; code: string; status: string }>;
  rounds: Round[];
  final_approval: { final_version_id: string } | null;
  deposit: { status: string; repository_url: string; external_reference: string } | null;
}
interface Report { id: string; recommendation: string; general_assessment: string | null; confidential_comments: string | null }
interface Member { id: string; role: string; external_name: string | null; username: string | null; appointment_status: string; eligibility_status: string }

interface Props { thesisId: string; ar: boolean; ownThesis: boolean; committee: Member[]; onChanged: () => Promise<unknown> }

export const ThesisExamination: React.FC<Props> = ({ thesisId, ar, ownThesis, committee, onChanged }) => {
  const t = (a: string, e: string) => (ar ? a : e);
  const label = (map: Labels, key: string) => (map[key] ? t(map[key][0], map[key][1]) : key);
  const when = (iso: string) => new Date(iso).toLocaleString(ar ? 'ar-SA' : 'en-GB', { dateStyle: 'medium', timeStyle: 'short' });

  const [data, setData] = useState<Overview | null>(null);
  const [reports, setReports] = useState<Report[]>([]);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [links, setLinks] = useState<Record<string, string>>({});
  const [memberId, setMemberId] = useState('');
  const [sessionAt, setSessionAt] = useState('');
  const [venue, setVenue] = useState('IN_PERSON');
  const [place, setPlace] = useState('');
  const [decision, setDecision] = useState('');
  const [repoUrl, setRepoUrl] = useState('');
  const [reference, setReference] = useState('');
  const [library, setLibrary] = useState(false);
  const [studies, setStudies] = useState(false);

  const load = useCallback(async () => {
    const [overview, found] = await Promise.all([
      apiThesisAction(thesisId, '/examination', undefined, 'GET'),
      apiThesisAction(thesisId, '/examiner-reports', undefined, 'GET').catch(() => []),
    ]);
    setData(overview);
    setReports(found);
  }, [thesisId]);

  useEffect(() => {
    load().catch(() => setError(ar ? 'تعذر تحميل بيانات المناقشة.' : 'Could not load the examination data.'));
  }, [load, ar]);

  const run = async (action: () => Promise<unknown>) => {
    setBusy(true);
    setError('');
    try {
      await action();
      await load();
      await onChanged();
    } catch (failure) {
      const detail = failure instanceof Error ? failure.message : '';
      setError(`${t('تعذر تنفيذ العملية', 'The action failed')}${detail ? `: ${detail}` : '.'}`);
    } finally {
      setBusy(false);
    }
  };
  const post = (path: string, body?: unknown) => apiThesisAction(thesisId, path, body);

  if (!data) {
    return <Card>{error ? <p role="alert" className="m-0 text-[var(--ds-danger)]">{error}</p> : <p role="status" className="m-0">{t('جاري التحميل…', 'Loading…')}</p>}</Card>;
  }

  const open = data.rounds.find(r => !r.decision);
  const assigned = new Set(open?.assignments.map(a => a.committee_member_id));
  const candidates = committee.filter(m => m.appointment_status === 'APPROVED' && m.eligibility_status === 'ELIGIBLE' && !assigned.has(m.id));
  const blockers = [...new Set(data.readiness.blockers.map(b => b.code))];

  return (
    <div className="space-y-4" data-testid="thesis-examination">
      {error && <p role="alert" className="m-0 text-sm font-bold text-[var(--ds-danger)]">{error}</p>}
      {!data.can_final && (
        <p className="m-0 text-sm text-[var(--ds-text-secondary)]">{t('خطوات المناقشة ينفذها المشرف صاحب التوصية النهائية.', 'Examination steps are carried out by the final supervisor.')}</p>
      )}

      <Card>
        <h3 className="text-h3 mt-0">{t('1. المحطات', '1. Milestones')}</h3>
        {data.milestones.map(m => (
          <div key={m.id} className={`${box} mb-2 flex items-center justify-between gap-2`} data-testid="milestone">
            <span className="font-bold">{label(MILESTONES, m.code)}</span>
            {m.status === 'COMPLETED' ? <span className="text-[var(--ds-success)] font-bold">{t('مكتملة', 'Completed')}</span>
              : m.code !== 'CHAPTERS_APPROVED' && data.can_final ? <Button size="sm" disabled={busy} onClick={() => void run(() => post(`/milestones/${m.id}/complete`))}>{t('تأكيد الإكمال', 'Mark complete')}</Button>
                : <span className="text-[var(--ds-text-secondary)]">{m.code === 'CHAPTERS_APPROVED' ? t('تكتمل باعتماد كل الفصول', 'Completes when all chapters are approved') : t('غير مكتملة', 'Not completed')}</span>}
          </div>
        ))}
      </Card>

      <Card>
        <h3 className="text-h3 mt-0">{t('2. جولات المناقشة', '2. Examination rounds')}</h3>
        {data.rounds.length === 0 && <EmptyState bare title={t('لا جولات بعد', 'No rounds yet')} description={t('تُفتح الجولة بعد استيفاء شروط الجاهزية.', 'A round opens once the readiness gates are met.')} />}
        {data.rounds.map(round => (
          <article key={round.id} className={`${box} mb-3 space-y-3`} data-testid="exam-round">
            <p className="m-0 font-bold">
              {t('الجولة', 'Round')} {round.round_number} — {round.decision ? label(DECISIONS, round.decision) : t('بانتظار القرار', 'Awaiting decision')}
            </p>
            {round.sessions.map(s => <p key={s.id} className="m-0">{t('جلسة', 'Session')}: {when(s.scheduled_at)} · {label(VENUES, s.venue_type)}</p>)}
            {round.assignments.map(a => (
              <div key={a.id} className="rounded-lg border border-[var(--ds-border-subtle)] p-2" data-testid="examiner">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span>{a.name} · {label(ROLES, a.role)} · {label(STATUSES, a.status)}</span>
                  {data.can_final && !round.decision && a.external && (
                    <span className="flex gap-2">
                      {a.status === 'APPROVED' && (
                        <Button size="sm" disabled={busy} onClick={() => void run(async () => {
                          const expires = new Date(Date.now() + 30 * 24 * 3600 * 1000).toISOString();
                          const made = await post(`/examiner-assignments/${a.id}/invite`, { expires_at: expires });
                          setLinks(current => ({ ...current, [a.id]: `${window.location.origin}/thesis-examination/${made.token}` }));
                        })}>{t('إنشاء رابط الدعوة', 'Create invitation link')}</Button>
                      )}
                      {['INVITED', 'ACCEPTED'].includes(a.status) && (
                        <Button size="sm" variant="outline" disabled={busy} onClick={() => {
                          if (window.confirm(t('إلغاء تكليف هذا المناقش؟ لا يمكن إعادته في هذه الجولة.', 'Revoke this examiner? They cannot be re-added to this round.'))) {
                            void run(() => post(`/examiner-assignments/${a.id}/revoke`));
                          }
                        }}>{t('إلغاء التكليف', 'Revoke')}</Button>
                      )}
                    </span>
                  )}
                </div>
                {links[a.id] && (
                  <label className="mt-2 block font-bold">
                    {t('انسخ الرابط وأرسله للمناقش. يظهر مرة واحدة وصلاحيته 30 يومًا.', 'Copy this link to the examiner. It is shown once and lasts 30 days.')}
                    <input className={field} readOnly dir="ltr" value={links[a.id]} onFocus={e => e.target.select()} data-testid="invite-link" />
                  </label>
                )}
              </div>
            ))}

            {data.can_final && !round.decision && (
              <>
                {round.composition_gaps.length > 0 && <p className="m-0 text-[var(--ds-warning)]">{t('اللجنة لم تكتمل', 'Committee incomplete')}: {round.composition_gaps.join('، ')}</p>}
                <form className="flex flex-wrap items-end gap-2" onSubmit={e => { e.preventDefault(); if (memberId) void run(async () => { await post(`/examinations/${round.id}/assignments`, { committee_member_id: memberId }); setMemberId(''); }); }}>
                  <label className="min-w-[240px] flex-1 font-bold">{t('تكليف مناقش من اللجنة المعتمدة', 'Assign an approved committee member')}
                    <select className={field} value={memberId} onChange={e => setMemberId(e.target.value)} data-testid="assign-member">
                      <option value="">{candidates.length ? t('اختر عضوًا', 'Choose a member') : t('أضف أعضاء واعتمدهم من تبويب اللجنة', 'Add and clear members in the Committee tab')}</option>
                      {candidates.map(m => <option key={m.id} value={m.id}>{m.external_name || m.username} · {label(ROLES, m.role)}</option>)}
                    </select>
                  </label>
                  <Button type="submit" disabled={busy || !memberId}>{t('تكليف', 'Assign')}</Button>
                </form>
                <form className="grid gap-2 sm:grid-cols-3" onSubmit={e => { e.preventDefault(); if (sessionAt) void run(async () => { await post(`/examinations/${round.id}/defense-session`, { scheduled_at: new Date(sessionAt).toISOString(), venue_type: venue, venue: place ? { location: place } : {} }); setSessionAt(''); setPlace(''); }); }}>
                  <label className="font-bold">{t('موعد الجلسة', 'Session time')}<input type="datetime-local" className={field} value={sessionAt} onChange={e => setSessionAt(e.target.value)} required /></label>
                  <label className="font-bold">{t('طريقة الانعقاد', 'Format')}
                    <select className={field} value={venue} onChange={e => setVenue(e.target.value)}>{Object.keys(VENUES).map(v => <option key={v} value={v}>{label(VENUES, v)}</option>)}</select>
                  </label>
                  <label className="font-bold">{t('القاعة أو الرابط', 'Room or link')}<input className={field} value={place} onChange={e => setPlace(e.target.value)} /></label>
                  <Button type="submit" disabled={busy || !sessionAt}>{t('تحديد الجلسة', 'Schedule session')}</Button>
                </form>
                <form className="flex flex-wrap items-end gap-2" onSubmit={e => {
                  e.preventDefault();
                  if (decision && window.confirm(t('قرار المناقشة لا يمكن تغييره بعد تسجيله. تسجيله؟', 'The examination decision cannot be changed. Record it?'))) {
                    void run(async () => { await post(`/examinations/${round.id}/decision`, { decision }); setDecision(''); });
                  }
                }}>
                  <label className="min-w-[240px] flex-1 font-bold">{t('قرار اللجنة', 'Committee decision')}
                    <select className={field} value={decision} onChange={e => setDecision(e.target.value)} data-testid="decision">
                      <option value="">{t('اختر القرار', 'Choose the decision')}</option>
                      {Object.keys(DECISIONS).map(d => <option key={d} value={d}>{label(DECISIONS, d)}</option>)}
                    </select>
                  </label>
                  <Button type="submit" disabled={busy || !decision || round.composition_gaps.length > 0}>{t('تسجيل القرار', 'Record decision')}</Button>
                </form>
              </>
            )}
          </article>
        ))}
        {!open && data.can_final && (
          <>
            {blockers.length > 0 && <p className="text-sm text-[var(--ds-warning)]">{t('قبل فتح الجولة', 'Before opening a round')}: {blockers.map(b => label(BLOCKERS, b)).join('، ')}</p>}
            <Button disabled={busy || data.readiness.system_status !== 'READY'} onClick={() => void run(() => post('/examinations', {}))}>{t('فتح جولة مناقشة', 'Open an examination round')}</Button>
          </>
        )}
      </Card>

      {reports.length > 0 && (
        <Card>
          <h3 className="text-h3 mt-0">{t('تقارير المناقشين', 'Examiner reports')}</h3>
          {reports.map(r => (
            <article key={r.id} className={`${box} mb-2`}>
              <p className="m-0 font-bold">{label(DECISIONS, r.recommendation)}</p>
              {r.general_assessment && <p className="mb-0 whitespace-pre-wrap">{r.general_assessment}</p>}
              {r.confidential_comments && <p className="mb-0 whitespace-pre-wrap text-[var(--ds-text-secondary)]">{t('ملاحظات سرية', 'Confidential')}: {r.confidential_comments}</p>}
            </article>
          ))}
        </Card>
      )}

      <Card>
        <h3 className="text-h3 mt-0">{t('3. الإيداع', '3. Deposit')}</h3>
        {data.deposit?.status === 'VERIFIED' ? (
          <p className="m-0 font-bold text-[var(--ds-success)]">{t('أُودعت الرسالة', 'Thesis deposited')}: {data.deposit.external_reference} · <span dir="ltr">{data.deposit.repository_url}</span></p>
        ) : !data.final_approval ? (
          <p className="m-0 text-sm text-[var(--ds-text-secondary)]">{t('يبدأ الإيداع بعد اعتماد الدراسات العليا للنسخة النهائية.', 'Deposit starts after Graduate Studies approves the final version.')}</p>
        ) : !data.is_admin || ownThesis ? (
          <p className="m-0 text-sm text-[var(--ds-text-secondary)]">{t('الإيداع تسجله الدراسات العليا: مدير مؤسسة غير الطالب.', 'Graduate Studies records the deposit: an organization admin other than the student.')}</p>
        ) : (
          <form className="space-y-2" onSubmit={e => {
            e.preventDefault();
            void run(() => post('/deposit', { final_version_id: data.final_approval?.final_version_id, repository_mode: 'MANUAL', repository_url: repoUrl, external_reference: reference, clearance: { library, graduate_studies: studies } }));
          }}>
            <label className="block text-sm font-bold">{t('رابط المستودع', 'Repository link')}<input type="url" className={field} value={repoUrl} onChange={e => setRepoUrl(e.target.value)} required /></label>
            <label className="block text-sm font-bold">{t('رقم الإيداع', 'Deposit reference')}<input className={field} value={reference} onChange={e => setReference(e.target.value)} required /></label>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={library} onChange={e => setLibrary(e.target.checked)} />{t('مخالصة المكتبة', 'Library clearance')}</label>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={studies} onChange={e => setStudies(e.target.checked)} />{t('مخالصة الدراسات العليا', 'Graduate Studies clearance')}</label>
            <Button type="submit" disabled={busy || !library || !studies}>{t('تسجيل الإيداع', 'Record deposit')}</Button>
          </form>
        )}
      </Card>
    </div>
  );
};
