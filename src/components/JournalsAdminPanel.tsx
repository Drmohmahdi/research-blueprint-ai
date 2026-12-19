import React, { useCallback, useEffect, useState } from 'react';

import { Card } from '../design-system/components/Card';
import { Button } from '../design-system/components/Button';
import { EmptyState } from '../design-system/components/Feedback';
import { apiImportJournals, apiSearchJournals, type CatalogJournal, type JournalImportResult } from '../utils/api';
import { parseJournalCsv } from '../utils/journalCsv';

const field = 'mt-1 w-full rounded-xl border border-[var(--ds-border-default)] bg-[var(--ds-surface-secondary)] p-3 text-sm';
const BATCH = 2000;

export const JournalsAdminPanel: React.FC<{ language: 'ar' | 'en' }> = ({ language }) => {
  const t = (ar: string, en: string) => (language === 'ar' ? ar : en);
  const [journals, setJournals] = useState<CatalogJournal[]>([]);
  const [query, setQuery] = useState('');
  const [source, setSource] = useState('');
  const [rows, setRows] = useState<Array<Record<string, string>>>([]);
  const [single, setSingle] = useState({ title: '', issn: '', publisher: '', quartile: '' });
  const [result, setResult] = useState<JournalImportResult | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(async (q: string) => {
    try {
      setJournals(await apiSearchJournals(q));
    } catch {
      setError(language === 'ar' ? 'تعذر تحميل الدليل.' : 'Could not load the catalog.');
    }
  }, [language]);

  useEffect(() => {
    const timer = setTimeout(() => void load(query), 300);
    return () => clearTimeout(timer);
  }, [load, query]);

  const send = async (items: Array<Record<string, string>>) => {
    setBusy(true);
    setError('');
    setResult(null);
    const total: JournalImportResult = { created: 0, updated: 0, error_count: 0, errors: [] };
    try {
      for (let start = 0; start < items.length; start += BATCH) {
        const part = await apiImportJournals(source.trim(), items.slice(start, start + BATCH));
        total.created += part.created;
        total.updated += part.updated;
        total.error_count += part.error_count;
        total.errors.push(...part.errors.map(e => ({ ...e, row: e.row + start })));
      }
      setRows([]);
      setSingle({ title: '', issn: '', publisher: '', quartile: '' });
    } catch {
      setError(t('تعذر الحفظ. ربما حُفظ جزء من الملف، وإعادة استيراده آمنة.', 'Saving failed. Part of the file may be saved; importing it again is safe.'));
    } finally {
      setResult(total);
      await load(query);
      setBusy(false);
    }
  };

  const readFile = async (file: File | undefined) => {
    if (!file) return;
    setError('');
    setResult(null);
    const parsed = parseJournalCsv(await file.text());
    if (!parsed.length) setError(t('لم أجد صفوفًا. يلزم سطر عناوين فيه العمود title.', 'No rows found. A header line with a title column is required.'));
    setRows(parsed);
  };

  const named = source.trim().length >= 2;

  return (
    <div className="space-y-4" data-testid="journals-admin">
      {error && <p role="alert" className="m-0 text-sm font-bold text-[var(--ds-danger)]">{error}</p>}
      {result && (
        <div role="status" className="text-sm font-bold">
          <p className="m-0">{t(`أُضيف ${result.created}، وحُدّث ${result.updated}، ورُفض ${result.error_count}.`, `Added ${result.created}, updated ${result.updated}, rejected ${result.error_count}.`)}</p>
          {result.errors.slice(0, 5).map(e => <p key={e.row} className="m-0 text-[var(--ds-danger)]">{t('الصف', 'Row')} {e.row}: {e.reason}</p>)}
        </div>
      )}

      <Card className="space-y-3">
        <label className="block text-sm font-bold">{t('مصدر البيانات (مطلوب)', 'Data source (required)')}
          <input className={field} value={source} onChange={e => setSource(e.target.value)} placeholder={t('مثال: قائمة المجلات المعتمدة في الجامعة 2026', 'e.g. University approved journals 2026')} />
        </label>
        <label className="block text-sm font-bold">{t('ملف CSV بالأعمدة: title, issn, eissn, publisher, quartile', 'CSV file with columns: title, issn, eissn, publisher, quartile')}
          <input type="file" accept=".csv,text/csv" className={field} data-testid="journal-file" onChange={e => { void readFile(e.target.files?.[0]); e.target.value = ''; }} />
        </label>
        <Button disabled={busy || !named || !rows.length} onClick={() => void send(rows)}>
          {t(`استيراد ${rows.length} مجلة`, `Import ${rows.length} journals`)}
        </Button>
        <form className="grid gap-2 sm:grid-cols-4" onSubmit={e => { e.preventDefault(); if (named) void send([Object.fromEntries(Object.entries(single).filter(([, v]) => v.trim()))]); }}>
          <label className="text-sm font-bold">{t('اسم المجلة', 'Title')}<input className={field} value={single.title} onChange={e => setSingle({ ...single, title: e.target.value })} required minLength={2} /></label>
          <label className="text-sm font-bold">ISSN<input className={field} dir="ltr" value={single.issn} onChange={e => setSingle({ ...single, issn: e.target.value })} /></label>
          <label className="text-sm font-bold">{t('الناشر', 'Publisher')}<input className={field} value={single.publisher} onChange={e => setSingle({ ...single, publisher: e.target.value })} /></label>
          <label className="text-sm font-bold">{t('الربع', 'Quartile')}
            <select className={field} value={single.quartile} onChange={e => setSingle({ ...single, quartile: e.target.value })}>
              <option value="">{t('غير محدد', 'Not set')}</option>
              {['Q1', 'Q2', 'Q3', 'Q4'].map(q => <option key={q}>{q}</option>)}
            </select>
          </label>
          <Button type="submit" disabled={busy || !named}>{t('إضافة أو تحديث مجلة', 'Add or update journal')}</Button>
        </form>
      </Card>

      <Card className="space-y-2">
        <label className="block text-sm font-bold">{t('بحث بالاسم أو ISSN', 'Search by title or ISSN')}
          <input className={field} value={query} onChange={e => setQuery(e.target.value)} />
        </label>
        {journals.length === 0 ? (
          <EmptyState bare title={t('لا مجلات', 'No journals')} description={t('استورد ملفًا من مصدر موثوق.', 'Import a file from a trusted source.')} />
        ) : journals.map(j => (
          <article key={j.id} className="rounded-xl bg-[var(--ds-surface-secondary)] p-3 text-sm" data-testid="journal-row">
            <p className="m-0 font-bold">{j.title} · {j.quartile ?? t('بلا ربع', 'no quartile')}</p>
            <p className="m-0 text-[var(--ds-text-secondary)]">{[j.issn, j.publisher, j.source, j.retrieved_at.slice(0, 10)].filter(Boolean).join(' · ')}</p>
          </article>
        ))}
        {journals.length === 200 && <p className="m-0 text-caption text-[var(--ds-text-secondary)]">{t('تظهر أول 200 نتيجة. استخدم البحث.', 'Showing the first 200 results. Use search.')}</p>}
      </Card>
    </div>
  );
};
