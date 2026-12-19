// Keyword-based first-pass coding. It is not an AI model: every quote it returns
// is a sentence copied from the researcher's own transcript.

export interface QualitativeTheme {
  themeAr: string;
  themeEn: string;
  codeAr: string;
  codeEn: string;
  quoteAr: string;
  quoteEn: string;
}

const CODEBOOK = [
  {
    keywords: ['دافعية', 'motivation'],
    themeAr: 'تعزيز دافعية التعلم والاهتمام الذاتي للطلاب',
    themeEn: 'Enhancing Learning Motivation and Intrinsic Interest',
    codeAr: 'الدافعية والاهتمام الموجه',
    codeEn: 'Motivation & Task Engagement'
  },
  {
    keywords: ['فهم', 'معقدة', 'understand', 'complex'],
    themeAr: 'تبسيط وتفكيك المفاهيم الدراسية الصعبة',
    themeEn: 'Simplification and Scaffolding of Complex Concepts',
    codeAr: 'فهم المسائل المعقدة والشروحات التفاعلية',
    codeEn: 'Conceptual Clarity & Interactive Scaffolding'
  },
  {
    keywords: ['تدريب', 'إدارة الصف', 'field training', 'internship'],
    themeAr: 'دمج المعارف النظرية بالتطبيق الميداني العملي',
    themeEn: 'Integrating Theoretical Knowledge with Field Practice',
    codeAr: 'التدريب الميداني والخبرة العملية',
    codeEn: 'Field Internship & Applied Skills'
  },
  {
    keywords: ['بنية', 'إنترنت', 'infrastructure', 'internet'],
    themeAr: 'تحديات البنية التحتية والاتصال بالشبكة في الفصول الذكية',
    themeEn: 'Infrastructure & Connectivity Challenges in Smart Classrooms',
    codeAr: 'جاهزية البيئة التعليمية والشبكات',
    codeEn: 'Classroom Infrastructure & Internet Stability'
  }
];

const splitSentences = (text: string): string[] =>
  (text.match(/[^.!?؟\n]+[.!?؟]*/g) ?? []).map(sentence => sentence.trim()).filter(Boolean);

export const codeTranscript = (transcript: string): QualitativeTheme[] => {
  const sentences = splitSentences(transcript);
  return CODEBOOK.flatMap(({ keywords, ...labels }) => {
    const quote = sentences.find(sentence => keywords.some(keyword => sentence.toLowerCase().includes(keyword)));
    return quote ? [{ ...labels, quoteAr: quote, quoteEn: quote }] : [];
  });
};

// Themes saved by the earlier version could carry quotes that were never said.
export const themesGroundedIn = (transcript: string, themes: QualitativeTheme[]): QualitativeTheme[] =>
  themes.filter(theme => [theme.quoteAr, theme.quoteEn].some(quote => Boolean(quote) && transcript.includes(quote)));
