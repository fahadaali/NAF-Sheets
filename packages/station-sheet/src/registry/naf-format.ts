// naf-format — the functions this package needs, copied unchanged from the
// registry fahadaali/naf-ui v2.41.0 (registry/naf/lib/format.ts; pin in
// .naf-version): isolate, formatNumber, formatCount and COUNT_FORMS, with the
// constants they read. Refresh them whenever the pin rises; never edit them
// here, and never write a formatter of its own beside them (naf-ui CLAUDE.md §8).

const NUMBER_FORMAT = new Intl.NumberFormat("en-US", {
  maximumFractionDigits: 0,
})

/**
 * يعزل قيمة اتجاهياً داخل نص عربي.
 *
 * للسلاسل الخام التي لا يصلح فيها <bdi>: رسائل confirm ونصوص الحالة
 * والتنبيهات. في JSX استعمل <bdi> لا هذه.
 *
 * المحرفان U+2068 (عزل أول) و U+2069 (إنهاء العزل).
 *
 * القاعدة توجب عزل كل رقم وتاريخ ومبلغ، و<bdi> يغطّي JSX وحده — فبدون
 * هذه الدالة تبقى كل رسالة فيها رقم منحرفة.
 *
 * @example
 *   setMsg(`تم حذف ${isolate(count)} عنصراً`)
 *   confirm(`حذف ${isolate(n)} عنصراً نهائياً؟`)
 */
export function isolate(value: string | number): string {
  return `\u2068${value}\u2069`
}

/** عدد صحيح بفاصل آلاف: 12400 -> "12,400" */
export function formatNumber(value: number): string {
  return NUMBER_FORMAT.format(value)
}

const PLURAL = new Intl.PluralRules("ar")

/** صيغ المعدود الخمس بالرفع؛ `{n}` موضع العدد. naf-terms.md «العدد والمعدود». */
export interface CountForms {
  /** 1 — بلا رقم: «يوم واحد». */
  one: string
  /** 2 — المثنّى بلا رقم: «يومان». */
  two: string
  /** 3–10 (و103–110…): جمعٌ مجرور — «{n} أيام». */
  few: string
  /** 11–99 (و111–199…): مفردٌ منصوب — «{n} يوماً». */
  many: string
  /** 0 و100 و101–102…: مفردٌ مجرور — «{n} يوم». */
  other: string
}

/**
 * عددٌ ومعدوده بالمطابقة: (3, COUNT_FORMS.day) -> "3 أيام"، (2, …) -> "يومان".
 *
 * العربية تغيّر المعدود بحسب العدد ستّ مرات، و«‹N› يوم» بصيغةٍ واحدة صحيحةٌ
 * في بعضها خاطئةٌ في أكثرها. الفئة من Intl.PluralRules("ar")، والصفر يأخذ
 * صيغة other. والرقم غربيٌّ معزول الاتجاه داخل النصّ. والصيغ بالرفع، فتوضع
 * العبارة حيث تُرفع: مبتدأً أو فاعلاً أو بعد نقطتين — لا بعد حرف جرّ.
 */
export function formatCount(value: number, forms: CountForms): string {
  const category = PLURAL.select(value)
  const form = category === "zero" ? forms.other : forms[category as keyof CountForms]
  return form.replace("{n}", isolate(formatNumber(value)))
}

/** صيغ المعدودات المشتركة — مرآة جدول naf-terms.md «العدد والمعدود». */
export const COUNT_FORMS = {
  day: { one: "يوم واحد", two: "يومان", few: "{n} أيام", many: "{n} يوماً", other: "{n} يوم" },
  article: { one: "مادة واحدة", two: "مادتان", few: "{n} مواد", many: "{n} مادةً", other: "{n} مادة" },
  principle: { one: "مبدأ واحد", two: "مبدآن", few: "{n} مبادئ", many: "{n} مبدأً", other: "{n} مبدأ" },
  law: { one: "نظام واحد", two: "نظامان", few: "{n} أنظمة", many: "{n} نظاماً", other: "{n} نظام" },
  item: { one: "عنصر واحد", two: "عنصران", few: "{n} عناصر", many: "{n} عنصراً", other: "{n} عنصر" },
  result: { one: "نتيجة واحدة", two: "نتيجتان", few: "{n} نتائج", many: "{n} نتيجةً", other: "{n} نتيجة" },
  version: { one: "نسخة واحدة", two: "نسختان", few: "{n} نسخ", many: "{n} نسخةً", other: "{n} نسخة" },
  message: { one: "رسالة واحدة", two: "رسالتان", few: "{n} رسائل", many: "{n} رسالةً", other: "{n} رسالة" },
  change: { one: "تغيير واحد", two: "تغييران", few: "{n} تغييرات", many: "{n} تغييراً", other: "{n} تغيير" },
  part: { one: "جزء واحد", two: "جزآن", few: "{n} أجزاء", many: "{n} جزءاً", other: "{n} جزء" },
  clause: { one: "بند واحد", two: "بندان", few: "{n} بنود", many: "{n} بنداً", other: "{n} بند" },
  transaction: { one: "عملية واحدة", two: "عمليتان", few: "{n} عمليات", many: "{n} عمليةً", other: "{n} عملية" },
  account: { one: "حساب واحد", two: "حسابان", few: "{n} حسابات", many: "{n} حساباً", other: "{n} حساب" },
  conversation: { one: "محادثة واحدة", two: "محادثتان", few: "{n} محادثات", many: "{n} محادثةً", other: "{n} محادثة" },
  post: { one: "منشور واحد", two: "منشوران", few: "{n} منشورات", many: "{n} منشوراً", other: "{n} منشور" },
  block: { one: "كتلة واحدة", two: "كتلتان", few: "{n} كتل", many: "{n} كتلةً", other: "{n} كتلة" },
  platform: { one: "منصة واحدة", two: "منصتان", few: "{n} منصات", many: "{n} منصةً", other: "{n} منصة" },
  news: { one: "خبر واحد", two: "خبران", few: "{n} أخبار", many: "{n} خبراً", other: "{n} خبر" },
  campaign: { one: "حملة واحدة", two: "حملتان", few: "{n} حملات", many: "{n} حملةً", other: "{n} حملة" },
  tweet: { one: "تغريدة واحدة", two: "تغريدتان", few: "{n} تغريدات", many: "{n} تغريدةً", other: "{n} تغريدة" },
  metric: { one: "مؤشر واحد", two: "مؤشران", few: "{n} مؤشرات", many: "{n} مؤشراً", other: "{n} مؤشر" },
  second: { one: "ثانية واحدة", two: "ثانيتان", few: "{n} ثوانٍ", many: "{n} ثانيةً", other: "{n} ثانية" },
  draft: { one: "مسودة واحدة", two: "مسودتان", few: "{n} مسودات", many: "{n} مسودةً", other: "{n} مسودة" },
  field: { one: "حقل واحد", two: "حقلان", few: "{n} حقول", many: "{n} حقلاً", other: "{n} حقل" },
  page: { one: "صفحة واحدة", two: "صفحتان", few: "{n} صفحات", many: "{n} صفحةً", other: "{n} صفحة" },
  minute: { one: "دقيقة واحدة", two: "دقيقتان", few: "{n} دقائق", many: "{n} دقيقةً", other: "{n} دقيقة" },
  hour: { one: "ساعة واحدة", two: "ساعتان", few: "{n} ساعات", many: "{n} ساعةً", other: "{n} ساعة" },
  form: { one: "نموذج واحد", two: "نموذجان", few: "{n} نماذج", many: "{n} نموذجاً", other: "{n} نموذج" },
  question: { one: "سؤال واحد", two: "سؤالان", few: "{n} أسئلة", many: "{n} سؤالاً", other: "{n} سؤال" },
  response: { one: "ردّ واحد", two: "ردّان", few: "{n} ردود", many: "{n} ردّاً", other: "{n} ردّ" },
  project: { one: "مشروع واحد", two: "مشروعان", few: "{n} مشاريع", many: "{n} مشروعاً", other: "{n} مشروع" },
  file: { one: "ملف واحد", two: "ملفان", few: "{n} ملفات", many: "{n} ملفاً", other: "{n} ملف" },
  option: { one: "خيار واحد", two: "خياران", few: "{n} خيارات", many: "{n} خياراً", other: "{n} خيار" },
  character: { one: "حرف واحد", two: "حرفان", few: "{n} أحرف", many: "{n} حرفاً", other: "{n} حرف" },
  attempt: { one: "محاولة واحدة", two: "محاولتان", few: "{n} محاولات", many: "{n} محاولةً", other: "{n} محاولة" },
  respondent: { one: "مجيب واحد", two: "مجيبان", few: "{n} مجيبين", many: "{n} مجيباً", other: "{n} مجيب" },
  case: { one: "قضية واحدة", two: "قضيتان", few: "{n} قضايا", many: "{n} قضيةً", other: "{n} قضية" },
  payment: { one: "دفعة واحدة", two: "دفعتان", few: "{n} دفعات", many: "{n} دفعةً", other: "{n} دفعة" },
  client: { one: "عميل واحد", two: "عميلان", few: "{n} عملاء", many: "{n} عميلاً", other: "{n} عميل" },
  invoice: { one: "فاتورة واحدة", two: "فاتورتان", few: "{n} فواتير", many: "{n} فاتورةً", other: "{n} فاتورة" },
  suggestion: { one: "اقتراح واحد", two: "اقتراحان", few: "{n} اقتراحات", many: "{n} اقتراحاً", other: "{n} اقتراح" },
  difference: { one: "اختلاف واحد", two: "اختلافان", few: "{n} اختلافات", many: "{n} اختلافاً", other: "{n} اختلاف" },
  title: { one: "عنوان واحد", two: "عنوانان", few: "{n} عناوين", many: "{n} عنواناً", other: "{n} عنوان" },
  time: { one: "مرّة واحدة", two: "مرّتان", few: "{n} مرّات", many: "{n} مرّةً", other: "{n} مرّة" },
  row: { one: "صفّ واحد", two: "صفّان", few: "{n} صفوف", many: "{n} صفّاً", other: "{n} صفّ" },
  tab: { one: "تبويب واحد", two: "تبويبان", few: "{n} تبويبات", many: "{n} تبويباً", other: "{n} تبويب" },
  problem: { one: "مشكلة واحدة", two: "مشكلتان", few: "{n} مشكلات", many: "{n} مشكلةً", other: "{n} مشكلة" },
  mainTask: { one: "مهمة رئيسية واحدة", two: "مهمتان رئيسيتان", few: "{n} مهام رئيسية", many: "{n} مهمةً رئيسية", other: "{n} مهمة رئيسية" },
  subtask: { one: "مهمة فرعية واحدة", two: "مهمتان فرعيتان", few: "{n} مهام فرعية", many: "{n} مهمةً فرعية", other: "{n} مهمة فرعية" },
} satisfies Record<string, CountForms>
