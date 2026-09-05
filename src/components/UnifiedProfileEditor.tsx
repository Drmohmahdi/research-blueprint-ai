import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { ROUTES } from '../router/routes';
import { PathPanel } from '../design-system/components/Navigation';
import { EmptyState } from '../design-system/components/Feedback';
import { useProject } from '../context/ProjectContext';
import { apiGetMyProfile, apiUpsertProfile, apiUploadFile, apiGetDownloadUrl } from '../utils/api';
import { AccountSessionsCard } from '../features/saas/AccountSessionsCard';
import { ACADEMIC_CHANNELS, OTHER_CHANNEL_TYPE } from '../config/academicChannels';
import {
  User,
  School,
  Plus,
  Trash2,
  CheckCircle,
  AlertCircle,
  Globe,
  Award,
  Sparkles,
  Loader2,
  Camera
} from 'lucide-react';

export const UnifiedProfileEditor: React.FC = () => {
  const { language, user } = useProject();
  const location = useLocation();
  const navigate = useNavigate();
  const tabFromPath = location.pathname.includes('/identifiers')
    ? 'identifiers'
    : location.pathname.includes('/affiliations')
      ? 'affiliations'
      : 'general';
  const [profile, setProfile] = useState<any>(null);
  const [activeTab, setActiveTab] = useState<'general' | 'identifiers' | 'affiliations'>(tabFromPath);

  useEffect(() => {
    setActiveTab(tabFromPath);
  }, [tabFromPath]);

  const openTab = (tab: 'general' | 'identifiers' | 'affiliations') => {
    setActiveTab(tab);
    navigate(tab === 'identifiers' ? ROUTES.PROFILE_IDENTIFIERS : tab === 'affiliations' ? ROUTES.PROFILE_AFFILIATIONS : ROUTES.PROFILE);
  };
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [msg, setMsg] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  // Load profile
  useEffect(() => {
    const load = async () => {
      try {
        const data = await apiGetMyProfile();
        if (data) {
          // Initialize empty lists if null
          setProfile({
            ...data,
            name_variants_json: data.name_variants_json || [],
            research_interests_json: data.research_interests_json || [],
            keywords_ar_json: data.keywords_ar_json || [],
            keywords_en_json: data.keywords_en_json || [],
            identifiers: data.identifiers || [],
            affiliations: data.affiliations || []
          });
        }
      } catch (e) {
        console.error("Failed to load profile", e);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const showMsg = (text: string, type: 'success' | 'error') => {
    setMsg({ text, type });
    setTimeout(() => setMsg(null), 5000);
  };

  const handleSave = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!profile) return;
    setSaving(true);
    try {
      const saved = await apiUpsertProfile(profile);
      if (saved) {
        setProfile({
          ...saved,
          name_variants_json: saved.name_variants_json || [],
          research_interests_json: saved.research_interests_json || [],
          keywords_ar_json: saved.keywords_ar_json || [],
          keywords_en_json: saved.keywords_en_json || [],
          identifiers: saved.identifiers || [],
          affiliations: saved.affiliations || []
        });
        showMsg(
          language === 'ar' ? 'تم حفظ الملف الأكاديمي الموحد بنجاح' : 'Unified academic profile saved successfully',
          'success'
        );
      } else {
        showMsg(language === 'ar' ? 'فشل الحفظ. تحقق من الاتصال بالخادم.' : 'Save failed. Check server connection.', 'error');
      }
    } catch  {
      showMsg(language === 'ar' ? 'خطأ غير متوقع أثناء الحفظ' : 'Unexpected error during save', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handlePhotoUpload = async (file: File) => {
    if (!profile) return;
    setUploadingPhoto(true);
    try {
      const uploaded = await apiUploadFile(undefined, file);
      if (!uploaded) {
        showMsg(language === 'ar' ? 'فشل رفع الصورة' : 'Photo upload failed', 'error');
        return;
      }
      const updatedProfile = { ...profile, profile_photo_file_id: uploaded.id };
      setProfile(updatedProfile);
      const saved = await apiUpsertProfile(updatedProfile);
      if (saved) {
        setProfile({
          ...saved,
          name_variants_json: saved.name_variants_json || [],
          research_interests_json: saved.research_interests_json || [],
          keywords_ar_json: saved.keywords_ar_json || [],
          keywords_en_json: saved.keywords_en_json || [],
          identifiers: saved.identifiers || [],
          affiliations: saved.affiliations || []
        });
        showMsg(language === 'ar' ? 'تم تحديث الصورة الشخصية' : 'Profile photo updated', 'success');
      }
    } finally {
      setUploadingPhoto(false);
    }
  };

  // Add new Identifier row
  const addIdentifier = () => {
    if (!profile) return;
    const newIdent = {
      identifier_type: 'ORCID',
      identifier_value: '',
      profile_url: '',
      status: 'UNVERIFIED',
      verification_method: 'MANUAL',
      metadata_json: {}
    };
    setProfile({
      ...profile,
      identifiers: [...profile.identifiers, newIdent]
    });
  };

  // Remove Identifier row
  const removeIdentifier = (index: number) => {
    if (!profile) return;
    const updated = [...profile.identifiers];
    updated.splice(index, 1);
    setProfile({
      ...profile,
      identifiers: updated
    });
  };

  const updateIdentifier = (index: number, field: string, val: string) => {
    if (!profile) return;
    const updated = [...profile.identifiers];
    updated[index] = { ...updated[index], [field]: val };
    setProfile({
      ...profile,
      identifiers: updated
    });
  };

  // Add Affiliation row
  const addAffiliation = () => {
    if (!profile) return;
    const newAff = {
      organization_name: '',
      college: '',
      department: '',
      position_title: '',
      academic_rank: '',
      start_date: '',
      end_date: '',
      is_current: false,
      country: '',
      verification_status: 'UNVERIFIED'
    };
    setProfile({
      ...profile,
      affiliations: [...profile.affiliations, newAff]
    });
  };

  // Remove Affiliation row
  const removeAffiliation = (index: number) => {
    if (!profile) return;
    const updated = [...profile.affiliations];
    updated.splice(index, 1);
    setProfile({
      ...profile,
      affiliations: updated
    });
  };

  const updateAffiliation = (index: number, field: string, val: any) => {
    if (!profile) return;
    const updated = [...profile.affiliations];
    updated[index] = { ...updated[index], [field]: val };
    setProfile({
      ...profile,
      affiliations: updated
    });
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4">
        <div className="w-12 h-12 rounded-full border-4 border-[var(--ds-primary)] border-t-transparent motion-safe:animate-spin"></div>
        <p className="text-body-sm text-[var(--ds-text-secondary)] font-semibold">
          {language === 'ar' ? 'جاري تحميل الملف الأكاديمي الموحد...' : 'Loading Unified Academic Profile...'}
        </p>
      </div>
    );
  }

  if (!profile) {
    return (
      <EmptyState
        title={language === 'ar' ? 'تعذر تحميل الملف' : 'Could not load profile'}
        description={language === 'ar' ? 'تعذر تحميل الملف الأكاديمي. حدّث الصفحة ثم أعد المحاولة.' : 'Could not load the academic profile. Refresh the page and try again.'}
      />
    );
  }

  // Completeness score color mapping
  const score = profile.completeness_score || 0;
  const scoreColor = score >= 80 ? 'text-success' : score >= 50 ? 'text-warning' : 'text-danger';
  const scoreBg = score >= 80 ? 'bg-[var(--ds-success-soft)] border-success/20' : score >= 50 ? 'bg-warning/10 border-warning/20' : 'bg-danger/10 border-danger/20';

  const t = {
    title: language === 'ar' ? 'الملف الأكاديمي الموحد' : 'Unified Academic Profile',
    desc: language === 'ar' ? 'إرساء الأساس الأكاديمي المشترك ومنع تكرار بيانات الباحثين عبر المنظومة' : 'Establish common academic foundation and prevent data duplication across modules',
    general: language === 'ar' ? 'المعلومات العامة' : 'General Info',
    identifiers: language === 'ar' ? 'معرفات وقنوات النشر' : 'Academic Identifiers',
    affiliations: language === 'ar' ? 'الانتماءات الوظيفية' : 'Affiliations',
    save: language === 'ar' ? 'حفظ التعديلات' : 'Save Changes',
    saving: language === 'ar' ? 'جاري الحفظ...' : 'Saving...',
    prefNameAr: language === 'ar' ? 'الاسم المفضل (بالعربية)' : 'Preferred Name (Arabic)',
    prefNameEn: language === 'ar' ? 'الاسم المفضل (بالإنجليزية)' : 'Preferred Name (English)',
    rank: language === 'ar' ? 'الدرجة العلمية الحالية' : 'Current Rank',
    targetRank: language === 'ar' ? 'الدرجة المستهدفة للترقية' : 'Target Rank',
    discipline: language === 'ar' ? 'التخصص العام (القديم)' : 'General Discipline (Legacy)',
    generalSpec: language === 'ar' ? 'التخصص العام المحدث' : 'General Specialization',
    specificSpec: language === 'ar' ? 'التخصص الدقيق' : 'Specific Specialization',
    instEmail: language === 'ar' ? 'البريد الإلكتروني المؤسسي' : 'Institutional Email',
    pubEmail: language === 'ar' ? 'البريد الإلكتروني العام' : 'Public Email',
    phone: language === 'ar' ? 'رقم الجوال' : 'Phone Number',
    shortBioAr: language === 'ar' ? 'السيرة الذاتية المختصرة (بالعربية)' : 'Short Bio (Arabic)',
    shortBioEn: language === 'ar' ? 'السيرة الذاتية المختصرة (بالإنجليزية)' : 'Short Bio (English)',
    fullBioAr: language === 'ar' ? 'السيرة الذاتية الكاملة (بالعربية)' : 'Full Bio (Arabic)',
    fullBioEn: language === 'ar' ? 'السيرة الذاتية الكاملة (بالإنجليزية)' : 'Full Bio (English)',
    visibility: language === 'ar' ? 'حالة الظهور للملف' : 'Visibility Status',
    completeness: language === 'ar' ? 'مؤشر اكتمال الملف' : 'Profile Completeness',
    addIdent: language === 'ar' ? 'إضافة قناة / معرف جديد' : 'Add New Identifier',
    addAff: language === 'ar' ? 'إضافة انتماء أكاديمي جديد' : 'Add New Affiliation',
  };

  return (
    <div className="max-w-6xl mx-auto p-4 md:p-6 space-y-6 dir-auto" style={{ direction: language === 'ar' ? 'rtl' : 'ltr' }}>
      
      <PathPanel accent="var(--ds-path-identity)">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <h2 className="text-h2 flex items-center gap-2 m-0 text-ink">
              <Award className="w-7 h-7 text-path-identity" />
              <span>{t.title}</span>
            </h2>
            <p className="text-caption text-secondary mt-1">{t.desc}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            {user?.username && (
              <button
                type="button"
                onClick={() => void navigator.clipboard.writeText(`${window.location.origin}/researcher/${encodeURIComponent(user.username)}`)}
                className="w-full md:w-auto px-5 py-2.5 border border-[var(--ds-border-default)] rounded-lg text-sm font-bold flex items-center justify-center gap-2 cursor-pointer"
              >
                {language === 'ar' ? 'نسخ الرابط العام' : 'Copy public link'}
              </button>
            )}
          <button
            onClick={() => handleSave()}
            disabled={saving}
            className="w-full md:w-auto px-5 py-2.5 bg-action hover:bg-action-hover text-on-action rounded-lg text-sm font-bold shadow-sm flex items-center justify-center gap-2 disabled:opacity-50 ds-transition cursor-pointer"
          >
            {saving ? t.saving : t.save}
          </button>
          </div>
        </div>
      </PathPanel>

      {msg && (
        <div className={`p-4 rounded-xl border flex items-center gap-2 text-sm ${
          msg.type === 'success' ? 'bg-[var(--ds-success-soft)] border-success/20 text-success' : 'bg-danger/10 border-danger/20 text-danger'
        }`}>
          {msg.type === 'success' ? <CheckCircle className="w-5 h-5 shrink-0" /> : <AlertCircle className="w-5 h-5 shrink-0" />}
          <span>{msg.text}</span>
        </div>
      )}

      {/* Grid Layout: Left sidebar (completeness index), Right workspace (form fields) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Profile Completeness card & Navigation */}
        <div className="lg:col-span-4 space-y-6">
          
          {/* Completeness Card */}
          <div className={`border p-6 rounded-2xl ${scoreBg} transition-all`}>
            <h3 className="text-h3 uppercase text-[var(--ds-text-secondary)] mb-4 flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-path-identity" />
              <span>{t.completeness}</span>
            </h3>
            
            <div className="flex items-center gap-6">
              {/* Circular score display */}
              <div className="relative w-20 h-20 shrink-0">
                <svg className="w-full h-full transform -rotate-90" viewBox="0 0 36 36">
                  <path
                    className="text-[var(--ds-border-subtle)]"
                    strokeWidth="3"
                    stroke="currentColor"
                    fill="none"
                    d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                  />
                  <path
                    className={scoreColor}
                    strokeWidth="3.5"
                    strokeDasharray={`${score}, 100`}
                    strokeLinecap="round"
                    stroke="currentColor"
                    fill="none"
                    d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                  />
                </svg>
                <div className="absolute inset-0 flex items-center justify-center">
                  <span className={`text-xl font-black ds-numeric ${scoreColor}`}>{score}%</span>
                </div>
              </div>

              <div>
                <span className="text-xs font-semibold text-[var(--ds-text-secondary)]">
                  {language === 'ar' ? 'نقاط القوة الأكاديمية للملف' : 'Academic profile strength points'}
                </span>
                <p className="text-caption text-[var(--ds-text-secondary)] mt-1.5">
                  {score >= 80 
                    ? (language === 'ar' ? 'ملفك الأكاديمي جاهز بنسبة ممتازة ويدعم النشر والترقيات بفعالية.' : 'Your academic profile is ready and supports promotions & publishing effectively.') 
                    : (language === 'ar' ? 'أكمل المعرفات المهنية مثل ORCID والانتماءات لزيادة نقاط اكتمال الملف.' : 'Complete professional identifiers like ORCID and affiliations to boost completion points.')
                  }
                </p>
              </div>
            </div>

            {/* Logical breakdown of score rules */}
            <div className="mt-5 pt-4 border-t border-[var(--ds-border-subtle)] space-y-2 text-[11px] text-[var(--ds-text-secondary)] font-medium">
              <div className="flex justify-between">
                <span>{language === 'ar' ? 'الاسم والبيانات الأساسية' : 'Name and basic details'}</span>
                <span className="text-ink font-bold ds-numeric">+20%</span>
              </div>
              <div className="flex justify-between">
                <span>{language === 'ar' ? 'البريد الأكاديمي المعتمد' : 'Verified Academic Email'}</span>
                <span className="text-ink font-bold ds-numeric">+10%</span>
              </div>
              <div className="flex justify-between">
                <span>{language === 'ar' ? 'التخصص الدقيق والعام' : 'General & Specific Fields'}</span>
                <span className="text-ink font-bold ds-numeric">+20%</span>
              </div>
              <div className="flex justify-between">
                <span>{language === 'ar' ? 'السيرة الذاتية المختصرة والكاملة' : 'Short & Full Biography'}</span>
                <span className="text-ink font-bold ds-numeric">+30%</span>
              </div>
              <div className="flex justify-between">
                <span>{language === 'ar' ? 'المعرفات الأكاديمية (ORCID)' : 'Identifiers (ORCID, Scholar)'}</span>
                <span className="text-ink font-bold ds-numeric">+10%</span>
              </div>
              <div className="flex justify-between">
                <span>{language === 'ar' ? 'الانتماءات الوظيفية والشهادات' : 'Academic Affiliations'}</span>
                <span className="text-ink font-bold ds-numeric">+10%</span>
              </div>
            </div>
          </div>

          {/* Navigation Tab Menu */}
          <div className="bg-[var(--ds-surface-primary)] border border-[var(--ds-border-subtle)] rounded-2xl p-2 flex flex-col gap-1 shadow-sm">
            <button
              onClick={() => openTab('general')}
              className={`w-full px-4 py-3 rounded-xl text-xs font-bold text-right flex items-center gap-2.5 transition-all cursor-pointer ${
                activeTab === 'general'
                  ? 'bg-[var(--ds-primary-soft)] text-ink'
                  : 'text-[var(--ds-text-secondary)] hover:bg-[var(--ds-surface-secondary)]'
              }`}
            >
              <User className="w-4 h-4 shrink-0" />
              <span>{t.general}</span>
            </button>

            <button
              onClick={() => openTab('identifiers')}
              className={`w-full px-4 py-3 rounded-xl text-xs font-bold text-right flex items-center gap-2.5 transition-all cursor-pointer ${
                activeTab === 'identifiers'
                  ? 'bg-[var(--ds-primary-soft)] text-ink'
                  : 'text-[var(--ds-text-secondary)] hover:bg-[var(--ds-surface-secondary)]'
              }`}
            >
              <Globe className="w-4 h-4 shrink-0" />
              <span>{t.identifiers}</span>
            </button>

            <button
              onClick={() => openTab('affiliations')}
              className={`w-full px-4 py-3 rounded-xl text-xs font-bold text-right flex items-center gap-2.5 transition-all cursor-pointer ${
                activeTab === 'affiliations'
                  ? 'bg-[var(--ds-primary-soft)] text-ink'
                  : 'text-[var(--ds-text-secondary)] hover:bg-[var(--ds-surface-secondary)]'
              }`}
            >
              <School className="w-4 h-4 shrink-0" />
              <span>{t.affiliations}</span>
            </button>
          </div>
        </div>

        {/* Form area */}
        <div className="lg:col-span-8 bg-[var(--ds-surface-primary)] border border-[var(--ds-border-subtle)] p-6 rounded-2xl shadow-sm">
          
          <form onSubmit={handleSave} className="space-y-6">
            
            {activeTab === 'general' && (
              <div className="space-y-4">
                <h2 className="text-h2 border-b border-[var(--ds-border-subtle)] pb-2 text-ink">
                  {language === 'ar' ? 'البيانات الشخصية والمهنية العامة' : 'General Personal & Professional Data'}
                </h2>

                {/* Profile photo */}
                <div className="flex items-center gap-4">
                  <div className="w-16 h-16 rounded-full overflow-hidden bg-[var(--ds-surface-secondary)] border border-[var(--ds-border-subtle)] flex items-center justify-center shrink-0">
                    {profile.profile_photo_file_id ? (
                      <img
                        src={apiGetDownloadUrl(profile.profile_photo_file_id)}
                        alt=""
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <User className="w-7 h-7 text-[var(--ds-text-muted)]" />
                    )}
                  </div>
                  <label className="px-3 py-1.5 border border-[var(--ds-border-subtle)] hover:bg-[var(--ds-surface-secondary)] rounded-lg text-[11px] font-bold text-[var(--ds-text-secondary)] cursor-pointer flex items-center gap-1.5">
                    {uploadingPhoto ? <Loader2 className="w-3.5 h-3.5 motion-safe:animate-spin" /> : <Camera className="w-3.5 h-3.5" />}
                    <span>{language === 'ar' ? 'تغيير الصورة الشخصية' : 'Change profile photo'}</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      disabled={uploadingPhoto}
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) handlePhotoUpload(file);
                        e.target.value = '';
                      }}
                    />
                  </label>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="profile-pref-name-ar" className="block text-xs font-bold text-[var(--ds-text-secondary)] mb-1">{t.prefNameAr}</label>
                    <input
                      id="profile-pref-name-ar"
                      type="text"
                      value={profile.preferred_name_ar || ''}
                      onChange={(e) => setProfile({ ...profile, preferred_name_ar: e.target.value })}
                      className="w-full px-3 py-2 bg-[var(--ds-surface-secondary)] border border-[var(--ds-border-subtle)] text-[var(--ds-text-primary)] rounded-lg text-xs focus:ring-2 focus:ring-[var(--ds-primary-soft)] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label htmlFor="profile-pref-name-en" className="block text-xs font-bold text-[var(--ds-text-secondary)] mb-1">{t.prefNameEn}</label>
                    <input
                      id="profile-pref-name-en"
                      type="text"
                      value={profile.preferred_name_en || ''}
                      onChange={(e) => setProfile({ ...profile, preferred_name_en: e.target.value })}
                      className="w-full px-3 py-2 bg-[var(--ds-surface-secondary)] border border-[var(--ds-border-subtle)] text-[var(--ds-text-primary)] rounded-lg text-xs focus:ring-2 focus:ring-[var(--ds-primary-soft)] focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="profile-current-rank" className="block text-xs font-bold text-[var(--ds-text-secondary)] mb-1">{t.rank}</label>
                    <input
                      id="profile-current-rank"
                      type="text"
                      placeholder={language === 'ar' ? 'أستاذ مشارك، أستاذ مساعد، إلخ' : 'Assistant Professor, Associate Professor'}
                      value={profile.current_rank || ''}
                      onChange={(e) => setProfile({ ...profile, current_rank: e.target.value })}
                      className="w-full px-3 py-2 bg-[var(--ds-surface-secondary)] border border-[var(--ds-border-subtle)] text-[var(--ds-text-primary)] rounded-lg text-xs focus:ring-2 focus:ring-[var(--ds-primary-soft)] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label htmlFor="profile-target-rank" className="block text-xs font-bold text-[var(--ds-text-secondary)] mb-1">{t.targetRank}</label>
                    <input
                      id="profile-target-rank"
                      type="text"
                      placeholder={language === 'ar' ? 'أستاذ بروفيسور، أستاذ مشارك، إلخ' : 'Professor, Associate Professor'}
                      value={profile.target_rank || ''}
                      onChange={(e) => setProfile({ ...profile, target_rank: e.target.value })}
                      className="w-full px-3 py-2 bg-[var(--ds-surface-secondary)] border border-[var(--ds-border-subtle)] text-[var(--ds-text-primary)] rounded-lg text-xs focus:ring-2 focus:ring-[var(--ds-primary-soft)] focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label htmlFor="profile-discipline" className="block text-xs font-bold text-[var(--ds-text-secondary)] mb-1">{t.discipline}</label>
                    <input
                      id="profile-discipline"
                      type="text"
                      value={profile.discipline || ''}
                      onChange={(e) => setProfile({ ...profile, discipline: e.target.value })}
                      className="w-full px-3 py-2 bg-[var(--ds-surface-secondary)] border border-[var(--ds-border-subtle)] text-[var(--ds-text-primary)] rounded-lg text-xs focus:ring-2 focus:ring-[var(--ds-primary-soft)] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label htmlFor="profile-general-spec" className="block text-xs font-bold text-[var(--ds-text-secondary)] mb-1">{t.generalSpec}</label>
                    <input
                      id="profile-general-spec"
                      type="text"
                      value={profile.general_specialization || ''}
                      onChange={(e) => setProfile({ ...profile, general_specialization: e.target.value })}
                      className="w-full px-3 py-2 bg-[var(--ds-surface-secondary)] border border-[var(--ds-border-subtle)] text-[var(--ds-text-primary)] rounded-lg text-xs focus:ring-2 focus:ring-[var(--ds-primary-soft)] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label htmlFor="profile-specific-spec" className="block text-xs font-bold text-[var(--ds-text-secondary)] mb-1">{t.specificSpec}</label>
                    <input
                      id="profile-specific-spec"
                      type="text"
                      value={profile.specific_specialization || ''}
                      onChange={(e) => setProfile({ ...profile, specific_specialization: e.target.value })}
                      className="w-full px-3 py-2 bg-[var(--ds-surface-secondary)] border border-[var(--ds-border-subtle)] text-[var(--ds-text-primary)] rounded-lg text-xs focus:ring-2 focus:ring-[var(--ds-primary-soft)] focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label htmlFor="profile-institutional-email" className="block text-xs font-bold text-[var(--ds-text-secondary)] mb-1">{t.instEmail}</label>
                    <input
                      id="profile-institutional-email"
                      type="email"
                      value={profile.institutional_email || ''}
                      onChange={(e) => setProfile({ ...profile, institutional_email: e.target.value })}
                      className="w-full px-3 py-2 bg-[var(--ds-surface-secondary)] border border-[var(--ds-border-subtle)] text-[var(--ds-text-primary)] rounded-lg text-xs focus:ring-2 focus:ring-[var(--ds-primary-soft)] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label htmlFor="profile-public-email" className="block text-xs font-bold text-[var(--ds-text-secondary)] mb-1">{t.pubEmail}</label>
                    <input
                      id="profile-public-email"
                      type="email"
                      value={profile.public_email || ''}
                      onChange={(e) => setProfile({ ...profile, public_email: e.target.value })}
                      className="w-full px-3 py-2 bg-[var(--ds-surface-secondary)] border border-[var(--ds-border-subtle)] text-[var(--ds-text-primary)] rounded-lg text-xs focus:ring-2 focus:ring-[var(--ds-primary-soft)] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label htmlFor="profile-phone" className="block text-xs font-bold text-[var(--ds-text-secondary)] mb-1">{t.phone}</label>
                    <input
                      id="profile-phone"
                      type="text"
                      value={profile.phone || ''}
                      onChange={(e) => setProfile({ ...profile, phone: e.target.value })}
                      className="w-full px-3 py-2 bg-[var(--ds-surface-secondary)] border border-[var(--ds-border-subtle)] text-[var(--ds-text-primary)] rounded-lg text-xs focus:ring-2 focus:ring-[var(--ds-primary-soft)] focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="profile-short-bio-ar" className="block text-xs font-bold text-[var(--ds-text-secondary)] mb-1">{t.shortBioAr}</label>
                    <textarea
                      id="profile-short-bio-ar"
                      rows={3}
                      value={profile.short_bio_ar || ''}
                      onChange={(e) => setProfile({ ...profile, short_bio_ar: e.target.value })}
                      className="w-full px-3 py-2 bg-[var(--ds-surface-secondary)] border border-[var(--ds-border-subtle)] text-[var(--ds-text-primary)] rounded-lg text-xs focus:ring-2 focus:ring-[var(--ds-primary-soft)] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label htmlFor="profile-short-bio-en" className="block text-xs font-bold text-[var(--ds-text-secondary)] mb-1">{t.shortBioEn}</label>
                    <textarea
                      id="profile-short-bio-en"
                      rows={3}
                      value={profile.short_bio_en || ''}
                      onChange={(e) => setProfile({ ...profile, short_bio_en: e.target.value })}
                      className="w-full px-3 py-2 bg-[var(--ds-surface-secondary)] border border-[var(--ds-border-subtle)] text-[var(--ds-text-primary)] rounded-lg text-xs focus:ring-2 focus:ring-[var(--ds-primary-soft)] focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="profile-visibility-status" className="block text-xs font-bold text-[var(--ds-text-secondary)] mb-1">{t.visibility}</label>
                  <select
                    id="profile-visibility-status"
                    value={profile.visibility_status || 'PUBLIC'}
                    onChange={(e) => setProfile({ ...profile, visibility_status: e.target.value })}
                    className="w-full px-3 py-2 bg-[var(--ds-surface-secondary)] border border-[var(--ds-border-subtle)] text-[var(--ds-text-primary)] rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-[var(--ds-primary-soft)]"
                  >
                    <option value="PUBLIC">{language === 'ar' ? 'عام (متاح للجميع)' : 'Public (Visible to everyone)'}</option>
                    <option value="INSTITUTIONAL">{language === 'ar' ? 'مؤسسي (منسوبي الجامعة فقط)' : 'Institutional (My university only)'}</option>
                    <option value="PRIVATE">{language === 'ar' ? 'خاص (لي فقط)' : 'Private (Only me)'}</option>
                  </select>
                </div>
              </div>
            )}

            {activeTab === 'identifiers' && (
              <div className="space-y-4">
                <div className="flex justify-between items-center border-b border-[var(--ds-border-subtle)] pb-2">
                  <h2 className="text-h2 text-ink">
                    {language === 'ar' ? 'المعرفات والقنوات الأكاديمية' : 'Academic Identifiers & Channels'}
                  </h2>
                  <button
                    type="button"
                    onClick={addIdentifier}
                    className="px-3 py-1.5 bg-action hover:bg-action-hover text-on-action rounded-lg text-caption font-bold flex items-center gap-1 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>{t.addIdent}</span>
                  </button>
                </div>

                <div className="bg-warning/5 border border-warning/10 p-4 rounded-xl flex gap-2.5 text-xs text-warning">
                  <AlertCircle className="w-5 h-5 shrink-0" />
                  <div>
                    <span className="font-bold">{language === 'ar' ? 'ملاحظة حول موثوقية المعرفات' : 'Note on Identifier Authenticity'}</span>
                    <p className="mt-1 leading-relaxed text-[11px] text-warning/80">
                      {language === 'ar' 
                        ? 'تخضع كافة قنوات النشر المضافة لتدقيق يدوي ومراجعة موثوقية من قِبل اللجنة الأكاديمية، ولا يتم منح شارة التحقق التلقائي بدون مطابقة البصمة الأكاديمية.'
                        : 'All added academic identifiers are subject to manual verification and authority checks by the academic committee. Auto-verification is not granted without authority alignment.'
                      }
                    </p>
                  </div>
                </div>

                <div className="space-y-3">
                  {profile.identifiers.length === 0 ? (
                    <EmptyState
                      bare
                      className="py-4"
                      title={language === 'ar' ? 'لا توجد قنوات بعد' : 'No channels yet'}
                      description={language === 'ar' ? 'أضف ORCID أو Google Scholar أو معرفًا أكاديميًا آخر.' : 'Add ORCID, Google Scholar, or another academic identifier.'}
                    />
                  ) : (
                    profile.identifiers.map((ident: any, idx: number) => (
                      <div key={idx} className="p-4 bg-[var(--ds-surface-secondary)] border border-[var(--ds-border-subtle)] rounded-xl flex flex-col md:flex-row gap-3 items-start md:items-center">
                        <div className="w-full md:w-1/4 space-y-1.5">
                          <label htmlFor={`identifier-type-${idx}`} className="block text-caption font-bold text-[var(--ds-text-secondary)] mb-1">
                            {language === 'ar' ? 'نوع المنصة / المعرف' : 'Channel / Platform Type'}
                          </label>
                          <select
                            id={`identifier-type-${idx}`}
                            value={ACADEMIC_CHANNELS.some(c => c.type === ident.identifier_type) ? ident.identifier_type : OTHER_CHANNEL_TYPE}
                            onChange={(e) => updateIdentifier(idx, 'identifier_type', e.target.value === OTHER_CHANNEL_TYPE ? '' : e.target.value)}
                            className="w-full px-2.5 py-1.5 bg-[var(--ds-surface-primary)] border border-[var(--ds-border-subtle)] text-[var(--ds-text-primary)] rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-[var(--ds-primary-soft)]"
                          >
                            {ACADEMIC_CHANNELS.map(c => (
                              <option key={c.type} value={c.type}>{c.label}</option>
                            ))}
                            <option value={OTHER_CHANNEL_TYPE}>{language === 'ar' ? 'أخرى...' : 'Other...'}</option>
                          </select>
                          {!ACADEMIC_CHANNELS.some(c => c.type === ident.identifier_type) && (
                            <input
                              type="text"
                              placeholder={language === 'ar' ? 'اكتب اسم المنصة' : 'Enter platform name'}
                              value={ident.identifier_type}
                              onChange={(e) => updateIdentifier(idx, 'identifier_type', e.target.value)}
                              className="w-full px-2.5 py-1.5 bg-[var(--ds-surface-primary)] border border-[var(--ds-border-subtle)] text-[var(--ds-text-primary)] rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-[var(--ds-primary-soft)]"
                            />
                          )}
                        </div>

                        <div className="w-full md:w-1/4">
                          <label htmlFor={`identifier-value-${idx}`} className="block text-caption font-bold text-[var(--ds-text-secondary)] mb-1">
                            {language === 'ar' ? 'قيمة المعرف الرقمي' : 'Identifier ID / Value'}
                          </label>
                          <input
                            id={`identifier-value-${idx}`}
                            type="text"
                            placeholder="0000-0002-1825-0097"
                            value={ident.identifier_value}
                            onChange={(e) => updateIdentifier(idx, 'identifier_value', e.target.value)}
                            className="w-full px-2.5 py-1.5 bg-[var(--ds-surface-primary)] border border-[var(--ds-border-subtle)] text-[var(--ds-text-primary)] rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-[var(--ds-primary-soft)]"
                          />
                        </div>

                        <div className="w-full md:w-1/3">
                          <label htmlFor={`identifier-url-${idx}`} className="block text-caption font-bold text-[var(--ds-text-secondary)] mb-1">
                            {language === 'ar' ? 'رابط الملف الأكاديمي' : 'Profile Page URL'}
                          </label>
                          <input
                            id={`identifier-url-${idx}`}
                            type="url"
                            placeholder="https://orcid.org/..."
                            value={ident.profile_url}
                            onChange={(e) => updateIdentifier(idx, 'profile_url', e.target.value)}
                            className="w-full px-2.5 py-1.5 bg-[var(--ds-surface-primary)] border border-[var(--ds-border-subtle)] text-[var(--ds-text-primary)] rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-[var(--ds-primary-soft)]"
                          />
                        </div>

                        <div className="flex gap-2 items-center self-end md:self-auto mt-2 md:mt-0">
                          <div className="flex flex-col items-center">
                            <span className="text-caption font-semibold text-[var(--ds-text-secondary)]">{language === 'ar' ? 'حالة التحقق' : 'Status'}</span>
                            <span className={`px-2 py-0.5 rounded-full text-caption font-bold mt-1 ${
                              ident.status === 'VERIFIED' ? 'bg-[var(--ds-success-soft)] text-success' : 'bg-[var(--ds-information-soft)] text-[var(--ds-information)]'
                            }`}>
                              {ident.status === 'VERIFIED' 
                                ? (language === 'ar' ? 'مؤكد' : 'Verified') 
                                : (language === 'ar' ? 'تدقيق يدوي' : 'Manual Audit')
                              }
                            </span>
                          </div>

                          <button
                            type="button"
                            onClick={() => removeIdentifier(idx)}
                            aria-label={language === 'ar' ? 'حذف هذا المعرف' : 'Remove this identifier'}
                            className="p-1.5 text-danger hover:bg-danger/10 rounded-lg transition-all mt-3 cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}

            {activeTab === 'affiliations' && (
              <div className="space-y-4">
                <div className="flex justify-between items-center border-b border-[var(--ds-border-subtle)] pb-2">
                  <h2 className="text-h2 text-ink">
                    {language === 'ar' ? 'تاريخ الانتماءات الأكاديمية والشهادات' : 'Academic Affiliations & Degrees'}
                  </h2>
                  <button
                    type="button"
                    onClick={addAffiliation}
                    className="px-3 py-1.5 bg-action hover:bg-action-hover text-on-action rounded-lg text-caption font-bold flex items-center gap-1 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>{t.addAff}</span>
                  </button>
                </div>

                <div className="space-y-4">
                  {profile.affiliations.length === 0 ? (
                    <EmptyState
                      bare
                      className="py-4"
                      title={language === 'ar' ? 'لا توجد انتماءات بعد' : 'No affiliations yet'}
                      description={language === 'ar' ? 'أضف جامعتك أو جهتك الأكاديمية الحالية أو السابقة.' : 'Add your current or previous academic affiliation.'}
                    />
                  ) : (
                    profile.affiliations.map((aff: any, idx: number) => (
                      <div key={idx} className="p-4 bg-[var(--ds-surface-secondary)] border border-[var(--ds-border-subtle)] rounded-xl space-y-3">
                        <div className="flex justify-between items-center">
                          <span className="text-xs font-bold text-ink">
                            {language === 'ar' ? `الانتماء الأكاديمي #${idx + 1}` : `Academic Affiliation #${idx + 1}`}
                          </span>
                          <button
                            type="button"
                            onClick={() => removeAffiliation(idx)}
                            aria-label={language === 'ar' ? 'حذف هذا الانتماء' : 'Remove this affiliation'}
                            className="p-1 text-danger hover:bg-danger/10 rounded transition-all cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                          <div>
                            <label htmlFor={`aff-org-name-${idx}`} className="block text-caption font-bold text-[var(--ds-text-secondary)] mb-1">
                              {language === 'ar' ? 'الجامعة / المؤسسة' : 'University / Institution'}
                            </label>
                            <input
                              id={`aff-org-name-${idx}`}
                              type="text"
                              required
                              placeholder={language === 'ar' ? 'مثال: جامعة الملك سعود' : 'e.g. King Saud University'}
                              value={aff.organization_name}
                              onChange={(e) => updateAffiliation(idx, 'organization_name', e.target.value)}
                              className="w-full px-2.5 py-1.5 bg-[var(--ds-surface-primary)] border border-[var(--ds-border-subtle)] text-[var(--ds-text-primary)] rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-[var(--ds-primary-soft)]"
                            />
                          </div>

                          <div>
                            <label htmlFor={`aff-college-${idx}`} className="block text-caption font-bold text-[var(--ds-text-secondary)] mb-1">
                              {language === 'ar' ? 'الكلية' : 'College'}
                            </label>
                            <input
                              id={`aff-college-${idx}`}
                              type="text"
                              placeholder={language === 'ar' ? 'مثال: كلية علوم الحاسب والمعلومات' : 'e.g. College of Computer Science'}
                              value={aff.college || ''}
                              onChange={(e) => updateAffiliation(idx, 'college', e.target.value)}
                              className="w-full px-2.5 py-1.5 bg-[var(--ds-surface-primary)] border border-[var(--ds-border-subtle)] text-[var(--ds-text-primary)] rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-[var(--ds-primary-soft)]"
                            />
                          </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                          <div>
                            <label htmlFor={`aff-department-${idx}`} className="block text-caption font-bold text-[var(--ds-text-secondary)] mb-1">
                              {language === 'ar' ? 'القسم الأكاديمي' : 'Department'}
                            </label>
                            <input
                              id={`aff-department-${idx}`}
                              type="text"
                              placeholder={language === 'ar' ? 'قسم تقنية المعلومات' : 'e.g. IT Department'}
                              value={aff.department || ''}
                              onChange={(e) => updateAffiliation(idx, 'department', e.target.value)}
                              className="w-full px-2.5 py-1.5 bg-[var(--ds-surface-primary)] border border-[var(--ds-border-subtle)] text-[var(--ds-text-primary)] rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-[var(--ds-primary-soft)]"
                            />
                          </div>

                          <div>
                            <label htmlFor={`aff-position-${idx}`} className="block text-caption font-bold text-[var(--ds-text-secondary)] mb-1">
                              {language === 'ar' ? 'المسمى الوظيفي' : 'Position Title'}
                            </label>
                            <input
                              id={`aff-position-${idx}`}
                              type="text"
                              placeholder={language === 'ar' ? 'أستاذ مشارك' : 'Associate Professor'}
                              value={aff.position_title || ''}
                              onChange={(e) => updateAffiliation(idx, 'position_title', e.target.value)}
                              className="w-full px-2.5 py-1.5 bg-[var(--ds-surface-primary)] border border-[var(--ds-border-subtle)] text-[var(--ds-text-primary)] rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-[var(--ds-primary-soft)]"
                            />
                          </div>

                          <div>
                            <label htmlFor={`aff-rank-${idx}`} className="block text-caption font-bold text-[var(--ds-text-secondary)] mb-1">
                              {language === 'ar' ? 'الرتبة الأكاديمية' : 'Academic Rank'}
                            </label>
                            <input
                              id={`aff-rank-${idx}`}
                              type="text"
                              value={aff.academic_rank || ''}
                              onChange={(e) => updateAffiliation(idx, 'academic_rank', e.target.value)}
                              className="w-full px-2.5 py-1.5 bg-[var(--ds-surface-primary)] border border-[var(--ds-border-subtle)] text-[var(--ds-text-primary)] rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-[var(--ds-primary-soft)]"
                            />
                          </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                          <div>
                            <label htmlFor={`aff-start-date-${idx}`} className="block text-caption font-bold text-[var(--ds-text-secondary)] mb-1">
                              {language === 'ar' ? 'تاريخ البدء' : 'Start Date'}
                            </label>
                            <input
                              id={`aff-start-date-${idx}`}
                              type="date"
                              value={aff.start_date || ''}
                              onChange={(e) => updateAffiliation(idx, 'start_date', e.target.value)}
                              className="w-full px-2.5 py-1.5 bg-[var(--ds-surface-primary)] border border-[var(--ds-border-subtle)] text-[var(--ds-text-primary)] rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-[var(--ds-primary-soft)]"
                            />
                          </div>

                          <div>
                            <label htmlFor={`aff-end-date-${idx}`} className="block text-caption font-bold text-[var(--ds-text-secondary)] mb-1">
                              {language === 'ar' ? 'تاريخ الانتهاء' : 'End Date'}
                            </label>
                            <input
                              id={`aff-end-date-${idx}`}
                              type="date"
                              disabled={aff.is_current}
                              value={aff.is_current ? '' : (aff.end_date || '')}
                              onChange={(e) => updateAffiliation(idx, 'end_date', e.target.value)}
                              className="w-full px-2.5 py-1.5 bg-[var(--ds-surface-primary)] border border-[var(--ds-border-subtle)] text-[var(--ds-text-primary)] rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-[var(--ds-primary-soft)] disabled:opacity-40"
                            />
                          </div>

                          <div className="flex items-center gap-2 mt-4 md:mt-6">
                            <input
                              type="checkbox"
                              id={`is-current-${idx}`}
                              checked={aff.is_current || false}
                              onChange={(e) => updateAffiliation(idx, 'is_current', e.target.checked)}
                              className="rounded border-[var(--ds-border-subtle)] text-[var(--ds-primary)] focus:ring-[var(--ds-primary-soft)] w-4 h-4 cursor-pointer"
                            />
                            <label htmlFor={`is-current-${idx}`} className="text-xs font-semibold text-[var(--ds-text-secondary)] cursor-pointer">
                              {language === 'ar' ? 'انتماء وظيفي حالي' : 'Current affiliation'}
                            </label>
                          </div>
                        </div>

                        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-3 pt-2">
                          <div className="flex items-center gap-2">
                            <span className="text-caption font-bold text-[var(--ds-text-secondary)]">
                              {language === 'ar' ? 'مستند الإثبات / المرفق:' : 'Evidence Attachment:'}
                            </span>
                            <span className={`text-caption font-medium ${aff.evidence_file_id ? 'text-success' : 'text-[var(--ds-text-muted)]'}`}>
                              {aff.evidence_file_id 
                                ? (language === 'ar' ? 'تم الرفع بنجاح' : 'Uploaded successfully') 
                                : (language === 'ar' ? 'لا يوجد ملف إثبات مرفق' : 'No evidence document attached')
                              }
                            </span>
                          </div>

                          <div className="flex items-center gap-2">
                            <span className="text-caption font-semibold text-[var(--ds-text-secondary)]">{language === 'ar' ? 'التحقق من الانتماء' : 'Verification'}</span>
                            <span className={`px-2.5 py-0.5 rounded-full text-caption font-bold ${
                              aff.verification_status === 'VERIFIED' ? 'bg-[var(--ds-success-soft)] text-success' : 'bg-[var(--ds-information-soft)] text-[var(--ds-information)]'
                            }`}>
                              {aff.verification_status === 'VERIFIED' 
                                ? (language === 'ar' ? 'تم التحقق' : 'Verified') 
                                : (language === 'ar' ? 'مستند معلق' : 'Manual verification')
                              }
                            </span>
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
            
          </form>
          <AccountSessionsCard language={language} />

        </div>
      </div>
      
    </div>
  );
};
