import React, { useCallback, useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { Trash2, UserPlus, Users } from 'lucide-react';

import { useProject } from '../../context/ProjectContext';
import {
  apiAddTeamMember,
  apiListMembers,
  apiRemoveTeamMember,
  apiResearchTeam,
  type ResearchTeamData,
} from '../../utils/api';
import { EmptyState } from '../../design-system/components/Feedback';

// Mirrors MEMBER_RELATIONSHIPS and can_edit_section() in the backend.
const ROLES = [
  { key: 'PI', ar: 'الباحث الرئيس', en: 'Principal investigator', ar2: 'يعدّل المشروع، ويدير الفريق، ويعتمد البروتوكول', en2: 'Edits the project, manages the team, approves protocols' },
  { key: 'CO_RESEARCHER', ar: 'باحث مشارك', en: 'Co-researcher', ar2: 'يعدّل المشروع', en2: 'Edits the project' },
  { key: 'DATA_ANALYST', ar: 'محلل بيانات', en: 'Data analyst', ar2: 'يعدّل المشروع', en2: 'Edits the project' },
  { key: 'RESEARCH_ASSISTANT', ar: 'مساعد باحث', en: 'Research assistant', ar2: 'يعدّل أقسام التصميم المسندة إليه فقط', en2: 'Edits only the assigned design sections' },
  { key: 'METHODOLOGY_REVIEWER', ar: 'مراجع منهجي', en: 'Methodology reviewer', ar2: 'يطّلع ويراجع البروتوكول دون تعديل', en2: 'Reads and reviews protocols, no editing' },
];

const SECTIONS = [
  ['idea', 'الفكرة', 'Idea'], ['problem', 'المشكلة', 'Problem'], ['gap', 'الفجوة', 'Gap'],
  ['objectives', 'الأهداف', 'Objectives'], ['question_ext', 'الأسئلة', 'Questions'], ['hypothesis_ext', 'الفرضيات', 'Hypotheses'],
  ['variable_registry', 'المتغيرات', 'Variables'], ['conceptual_framework', 'الإطار المفاهيمي', 'Conceptual framework'],
  ['theoretical_framework', 'الإطار النظري', 'Theoretical framework'], ['methodology', 'المنهج', 'Methodology'],
  ['sampling', 'العينة', 'Sampling'], ['measurement', 'القياس', 'Measurement'], ['procedure', 'الإجراءات', 'Procedure'],
  ['analysis', 'التحليل', 'Analysis'],
];

interface OrgMember { user_id: string; username: string; email?: string | null; status: string }

export const ResearchTeam: React.FC = () => {
  const { projectId = '' } = useParams<{ projectId: string }>();
  const { language } = useProject();
  const t = (ar: string, en: string) => (language === 'ar' ? ar : en);

  const [team, setTeam] = useState<ResearchTeamData | null>(null);
  const [orgMembers, setOrgMembers] = useState<OrgMember[]>([]);
  const [loadFailed, setLoadFailed] = useState(false);
  const [userId, setUserId] = useState('');
  const [role, setRole] = useState('CO_RESEARCHER');
  const [sections, setSections] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState('');

  const load = useCallback(async () => {
    setLoadFailed(false);
    try {
      const data = await apiResearchTeam(projectId);
      setTeam(data);
      if (data.can_manage) setOrgMembers((await apiListMembers()) ?? []);
    } catch {
      setLoadFailed(true);
    }
  }, [projectId]);

  useEffect(() => {
    setTeam(null);
    void load();
  }, [load]);

  const run = async (action: () => Promise<unknown>) => {
    setBusy(true);
    setActionError('');
    try {
      await action();
      await load();
    } catch (error) {
      const status = error instanceof Error ? error.message : '';
      setActionError(
        status === '403' ? t('لا تملك صلاحية إدارة هذا الفريق.', 'You cannot manage this team.')
          : status === '409' ? t('يوجد باحث رئيس معيّن بالفعل، أو أن هذا الشخص هو مالك المشروع.', 'A principal investigator is already assigned, or this person owns the project.')
            : t('تعذر تنفيذ العملية. أعد المحاولة.', 'The action failed. Try again.'),
      );
    } finally {
      setBusy(false);
    }
  };

  if (loadFailed) {
    return (
      <div className="p-8 space-y-3 text-[var(--ds-danger)]" role="alert">
        <p className="m-0">{t('تعذر تحميل فريق البحث. تحقق من الاتصال ومن صلاحيتك على المشروع.', 'Could not load the research team. Check your connection and project access.')}</p>
        <button type="button" onClick={() => void load()} className="px-3 py-1.5 rounded-lg bg-[var(--ds-primary)] text-white text-xs font-bold">
          {t('إعادة المحاولة', 'Try again')}
        </button>
      </div>
    );
  }
  if (!team) {
    return <div className="p-8 text-[var(--ds-text-secondary)]" aria-live="polite">{t('جاري تحميل فريق البحث…', 'Loading the research team…')}</div>;
  }

  const taken = new Set([team.owner_id, ...team.members.map(m => m.user_id)]);
  const candidates = orgMembers.filter(m => m.status === 'ACTIVE' && !taken.has(m.user_id));
  const roleInfo = (key: string) => ROLES.find(r => r.key === key);
  const sectionLabel = (key: string) => {
    const found = SECTIONS.find(s => s[0] === key);
    return found ? t(found[1], found[2]) : key;
  };
  const card = 'border border-[var(--ds-border-subtle)] rounded-xl bg-[var(--ds-surface-secondary)] p-4';
  const field = 'w-full mt-1 rounded-lg border border-[var(--ds-border-subtle)] bg-[var(--ds-surface-primary)] text-[var(--ds-text-primary)] p-2 text-sm';

  return (
    <div className="space-y-5" data-testid="research-team">
      <div>
        <h2 className="text-h2 text-[var(--ds-text-primary)] m-0">{t('فريق البحث', 'Research team')}</h2>
        <p className="text-body-sm text-[var(--ds-text-secondary)] m-0 mt-1">
          {t('أعضاء هذا المشروع وما يستطيع كل منهم فعله.', 'The people on this project and what each of them can do.')}
        </p>
      </div>

      {actionError && <p role="alert" className="m-0 text-sm text-[var(--ds-danger)]">{actionError}</p>}

      <ul className="space-y-2 list-none p-0">
        <li className={`${card} flex items-center gap-3`}>
          <Users size={16} className="text-[var(--ds-primary)]" />
          <span className="flex-1 text-sm font-bold text-[var(--ds-text-primary)]">{team.owner_username ?? team.owner_id}</span>
          <span className="text-caption font-bold text-[var(--ds-text-secondary)]">{t('مالك المشروع', 'Project owner')}</span>
        </li>
        {team.members.map(member => (
          <li key={member.id} className={`${card} flex items-center gap-3`} data-testid="team-member">
            <Users size={16} className="text-[var(--ds-primary)]" />
            <div className="flex-1">
              <p className="m-0 text-sm font-bold text-[var(--ds-text-primary)]">{member.username ?? member.user_id}</p>
              <p className="m-0 text-caption text-[var(--ds-text-secondary)]">
                {t(roleInfo(member.relationship)?.ar ?? member.relationship, roleInfo(member.relationship)?.en ?? member.relationship)}
                {member.relationship === 'RESEARCH_ASSISTANT' && ` — ${(member.assigned_sections ?? []).map(sectionLabel).join('، ') || t('لا أقسام مسندة', 'no sections assigned')}`}
              </p>
            </div>
            {team.can_manage && (
              <button
                type="button"
                disabled={busy}
                onClick={() => {
                  if (window.confirm(t(`إزالة ${member.username ?? ''} من الفريق؟`, `Remove ${member.username ?? ''} from the team?`))) {
                    void run(() => apiRemoveTeamMember(projectId, { user_id: member.user_id, relationship: member.relationship }));
                  }
                }}
                className="p-2 text-[var(--ds-danger)] disabled:opacity-50"
                aria-label={t(`إزالة ${member.username ?? ''}`, `Remove ${member.username ?? ''}`)}
              >
                <Trash2 size={16} />
              </button>
            )}
          </li>
        ))}
      </ul>

      {team.members.length === 0 && (
        <EmptyState bare title={t('لا أعضاء غير المالك', 'No members besides the owner')} description={t('أضف من يشاركك العمل على المشروع.', 'Add the people who work on this project with you.')} />
      )}

      {team.can_manage ? (
        <form
          className={`${card} space-y-3`}
          onSubmit={event => {
            event.preventDefault();
            if (!userId) return;
            void run(async () => {
              await apiAddTeamMember(projectId, { user_id: userId, relationship: role, assigned_sections: role === 'RESEARCH_ASSISTANT' ? sections : undefined });
              setUserId('');
              setSections([]);
            });
          }}
        >
          <h3 className="text-h4 m-0 text-[var(--ds-text-primary)]">{t('إضافة عضو', 'Add a member')}</h3>
          {candidates.length === 0 ? (
            <p className="m-0 text-caption text-[var(--ds-text-secondary)]">
              {t('لا يوجد أعضاء متاحون في المؤسسة. أضف الشخص إلى المؤسسة أولًا.', 'No organization members are available. Add the person to the organization first.')}
            </p>
          ) : (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="text-sm font-bold text-[var(--ds-text-primary)]">
                  {t('العضو', 'Member')}
                  <select className={field} value={userId} onChange={e => setUserId(e.target.value)} data-testid="team-user">
                    <option value="">{t('اختر عضوًا من المؤسسة', 'Choose an organization member')}</option>
                    {candidates.map(m => <option key={m.user_id} value={m.user_id}>{m.username}{m.email ? ` · ${m.email}` : ''}</option>)}
                  </select>
                </label>
                <label className="text-sm font-bold text-[var(--ds-text-primary)]">
                  {t('الدور', 'Role')}
                  <select className={field} value={role} onChange={e => setRole(e.target.value)} data-testid="team-role">
                    {ROLES.map(r => <option key={r.key} value={r.key}>{t(r.ar, r.en)}</option>)}
                  </select>
                </label>
              </div>
              <p className="m-0 text-caption text-[var(--ds-text-secondary)]">{t(roleInfo(role)?.ar2 ?? '', roleInfo(role)?.en2 ?? '')}</p>
              {role === 'RESEARCH_ASSISTANT' && (
                <fieldset className="flex flex-wrap gap-3 border-0 p-0 m-0">
                  <legend className="text-sm font-bold mb-1 text-[var(--ds-text-primary)]">{t('الأقسام المسندة', 'Assigned sections')}</legend>
                  {SECTIONS.map(([key]) => (
                    <label key={key} className="flex items-center gap-1 text-caption text-[var(--ds-text-primary)]">
                      <input
                        type="checkbox"
                        checked={sections.includes(key)}
                        onChange={e => setSections(e.target.checked ? [...sections, key] : sections.filter(s => s !== key))}
                      />
                      {sectionLabel(key)}
                    </label>
                  ))}
                </fieldset>
              )}
              <button
                type="submit"
                disabled={busy || !userId || (role === 'RESEARCH_ASSISTANT' && sections.length === 0)}
                className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[var(--ds-primary)] text-white text-sm font-bold disabled:opacity-50"
                data-testid="team-add"
              >
                <UserPlus size={16} /> {t('إضافة', 'Add')}
              </button>
            </>
          )}
        </form>
      ) : (
        <p className="m-0 text-caption text-[var(--ds-text-secondary)]">{t('إدارة الفريق لمالك المشروع والباحث الرئيس.', 'Only the project owner and the principal investigator manage the team.')}</p>
      )}
    </div>
  );
};

export default ResearchTeam;
