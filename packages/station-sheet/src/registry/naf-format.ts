// naf-format — copied whole and unchanged from the registry fahadaali/naf-ui
// v3.0.0 (registry/naf/lib/format.ts; pin in .naf-version). Refresh it whenever
// the pin rises; never edit it here (naf-ui CLAUDE.md §8).

/* ============================================================
   دوال التنسيق المشتركة لمنصات ناف.
   لا تنسّق رقماً ولا تاريخاً ولا مبلغاً في مكوّن. من هنا حصراً.

   القواعد المعتمدة:
   - أرقام غربية دائماً
   - فاصل الآلاف بالفاصلة
   - المبالغ بخانتين عشريتين دائماً
   - الوقت بنظام ٢٤ ساعة
   - التاريخ الميلادي: 2026/07/26
   - التاريخ الهجري: 1448/02/11 هـ
   ============================================================ */

const AMOUNT_FORMAT = new Intl.NumberFormat("en-US", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})

const NUMBER_FORMAT = new Intl.NumberFormat("en-US", {
  maximumFractionDigits: 0,
})

const PERCENT_FORMAT = new Intl.NumberFormat("en-US", {
  maximumFractionDigits: 1,
})

/**
 * كل تاريخ ووقت بتوقيت الرياض، أينما شُغّل الكود وأينما كان القارئ.
 *
 * بلا توقيتٍ صريح تحسب ‎getHours‎ وأخواتها بتوقيت الجهاز: على خادم Cloudflare
 * ‏UTC، فردٌّ وصل الحادية عشرة ليلاً بتوقيت الرياض يظهر بتاريخ اليوم السابق
 * والساعة الثامنة، وفي المتصفح يتبع جهاز القارئ فيرى اثنان موعداً واحداً
 * بوقتين. المواعيد القضائية والفواتير بتوقيت المملكة أصلاً. naf-terms.md §5.
 *
 * منصةٌ تحتاج توقيتاً آخر تستدعي ‎setTimeZone‎ مرّةً عند الإقلاع، من إعدادها
 * (‎NAF_TIMEZONE‎ مثلاً) — لا تنسّق تاريخاً بنفسها.
 */
export const DEFAULT_TIME_ZONE = "Asia/Riyadh"

let partsFormat = makePartsFormat(DEFAULT_TIME_ZONE)
let hijriFormat = makeHijriFormat(DEFAULT_TIME_ZONE)

function makePartsFormat(zone: string): Intl.DateTimeFormat {
  return new Intl.DateTimeFormat("en-US", {
    timeZone: zone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  })
}

function makeHijriFormat(zone: string): Intl.DateTimeFormat {
  return new Intl.DateTimeFormat("en-US-u-ca-islamic-umalqura-nu-latn", {
    timeZone: zone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  })
}

/** يغيّر التوقيت الذي تُحسب به كل التواريخ والأوقات. مرّةً عند الإقلاع. */
export function setTimeZone(zone: string): void {
  partsFormat = makePartsFormat(zone)
  hijriFormat = makeHijriFormat(zone)
}

function toDate(value: Date | string | number): Date {
  return value instanceof Date ? value : new Date(value)
}

interface ZonedParts {
  year: string
  month: string
  day: string
  hour: string
  minute: string
}

/** أجزاء التاريخ والوقت في التوقيت المعتمد، بخانتين للشهر واليوم والساعة والدقيقة. */
function zoned(value: Date | string | number): ZonedParts {
  const parts = partsFormat.formatToParts(toDate(value))
  const get = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((part) => part.type === type)?.value ?? ""
  return { year: get("year"), month: get("month"), day: get("day"), hour: get("hour"), minute: get("minute") }
}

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

/** المبلغ بلا رمز العملة: 12400 -> "12,400.00" */
export function formatAmount(value: number): string {
  return AMOUNT_FORMAT.format(value)
}

/**
 * مبلغ بالدولار الأمريكي: 12.4 -> "12.40 $".
 *
 * للتكاليف التي تُدفع بالدولار فعلاً، كفاتورة مزوّد نموذج الذكاء الاصطناعي
 * أو خدمة سحابية، تُعرض كما تصدر بها الفاتورة بلا تحويل. ليست بديلاً عن
 * الريال: كل مبلغ تتعامل به ناف مع عميل أو مورّد محلي يُعرض بـ Money من
 * naf-currency.
 *
 * القاعدة نفسها التي في naf-terms.md §٥ «المبالغ»: خانتان عشريتان دائماً،
 * والرمز بعد المبلغ. والمسافة بينهما غير قابلة للكسر حتى لا ينفصل الرمز
 * عن رقمه في آخر السطر. يُعزل في الواجهة كاملاً بـ<bdi> مع رمزه.
 */
export function formatUsd(value: number): string {
  return `${AMOUNT_FORMAT.format(value)}\u00A0$`
}

/**
 * مبلغ بالريال نصّاً: 12400 -> "12,400.00 ر.س".
 *
 * لكل سطحٍ لا يُحمَّل فيه خط الرمز U+20C1 ولا يُرسم فيه Money: المستند
 * المطبوع وPDF، ورسائل تليجرام وبيسكامب والبريد، ونصٌّ لا يقبل عنصراً
 * كـ<title> داخل SVG. في الواجهة يبقى Money وحده. والمسافة غير قابلة للكسر
 * حتى لا ينفصل «ر.س» عن رقمه في آخر السطر.
 */
export function formatSar(value: number): string {
  return `${AMOUNT_FORMAT.format(value)}\u00A0ر.س`
}

/**
 * مبلغ بعملةٍ أجنبية غير الدولار برمزها الدولي: (12.4, "eur") -> "12.40 EUR".
 *
 * الرمز الدولي (ISO 4217) لا رمز العملة: الرموز تلتبس — $ لأكثر من عملة —
 * وبعضها يحتاج خطاً. خانتان عشريتان والرمز بعد المبلغ كالريال والدولار.
 * الريال بـMoney أو formatSar، والدولار بـformatUsd؛ لا يمرّان من هنا.
 */
export function formatCurrency(value: number, code: string): string {
  return `${AMOUNT_FORMAT.format(value)}\u00A0${code.toUpperCase()}`
}

/** عدد صحيح بفاصل آلاف: 12400 -> "12,400" */
export function formatNumber(value: number): string {
  return NUMBER_FORMAT.format(value)
}

/**
 * عددٌ قد يكون كسرياً، بمنزلة عشرية واحدة في أقصى حدّ: 1.5 -> "1.5"، 2 -> "2".
 * لقيمةٍ كسرية تقف وحدها بعد نقطتين — «المدة الدنيا بالثواني: 1.5». لا تمرّ
 * بـformatCount لأن formatNumber يقرّب إلى عدد صحيح. naf-terms.md «العدد والمعدود».
 */
export function formatDecimal(value: number): string {
  return PERCENT_FORMAT.format(value)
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

/** صيغ الواحد والمثنّى بعد «قبل» — مجرورة، لا مرفوعة كما في COUNT_FORMS. */
const AGO_FORMS = {
  minute: { one: "دقيقة", two: "دقيقتين" },
  hour: { one: "ساعة", two: "ساعتين" },
  day: { one: "يوم", two: "يومين" },
} as const

/**
 * الوقت النسبي لما مضى قريباً: «الآن»، «قبل دقيقة»، «قبل دقيقتين»،
 * «قبل 5 دقائق»، «قبل 11 ساعةً»، «قبل 3 أيام». ما مضى عليه أسبوع فأكثر،
 * أو ما كان في المستقبل، يعود تاريخاً ووقتاً مطلقين من formatDateTime.
 *
 * «قبل» تجرّ ما بعدها، فالواحد والمثنّى من AGO_FORMS لا من COUNT_FORMS
 * («قبل دقيقتين» لا «قبل دقيقتان»)، والجمع والتمييز من COUNT_FORMS.
 */
export function formatRelativeTime(value: Date | string | number, now: Date = new Date()): string {
  const seconds = Math.floor((now.getTime() - new Date(value).getTime()) / 1000)
  if (seconds < 0) return formatDateTime(value)
  if (seconds < 60) return "الآن"
  const minutes = Math.floor(seconds / 60)
  const hours = Math.floor(minutes / 60)
  const days = Math.floor(hours / 24)
  const [n, unit] =
    minutes < 60 ? [minutes, "minute" as const] : hours < 24 ? [hours, "hour" as const] : [days, "day" as const]
  if (unit === "day" && days >= 7) return formatDateTime(value)
  const category = PLURAL.select(n)
  if (category === "one") return `قبل ${AGO_FORMS[unit].one}`
  if (category === "two") return `قبل ${AGO_FORMS[unit].two}`
  return `قبل ${formatCount(n, COUNT_FORMS[unit])}`
}

/**
 * المعدود وحده بلا رقمه، لبطاقة رقمٍ يُعرض فيها العدد كبيراً والمعدود تحته:
 * (14, COUNT_FORMS.day) -> "يوماً"، (3, …) -> "أيام"، (2, …) -> "يومان".
 *
 * الفئة كفئة formatCount، والصيغة صيغتها بعد حذف «{n}». إلا الواحد: صيغته
 * «يوم واحد» تكرّر الرقم الظاهر فوقها، فيأخذ المفرد من صيغة other — «يوم».
 * والمثنّى يبقى «يومان» كما هو. ولا تُستعمل حيث يقع الرقم والمعدود في سطرٍ
 * واحد: تلك formatCount.
 */
export function formatCountNoun(value: number, forms: CountForms): string {
  const category = PLURAL.select(value)
  const form =
    category === "zero" || category === "one" ? forms.other : forms[category as keyof CountForms]
  return form.replace("{n}", "").trim()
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
  month: { one: "شهر واحد", two: "شهران", few: "{n} أشهر", many: "{n} شهراً", other: "{n} شهر" },
  specializedWork: { one: "عمل متخصّص واحد", two: "عملان متخصّصان", few: "{n} أعمال متخصّصة", many: "{n} عملاً متخصّصاً", other: "{n} عمل متخصّص" },
  correspondence: { one: "مراسلة واحدة", two: "مراسلتان", few: "{n} مراسلات", many: "{n} مراسلةً", other: "{n} مراسلة" },
  document: { one: "مستند واحد", two: "مستندان", few: "{n} مستندات", many: "{n} مستنداً", other: "{n} مستند" },
  hearing: { one: "جلسة واحدة", two: "جلستان", few: "{n} جلسات", many: "{n} جلسةً", other: "{n} جلسة" },
} satisfies Record<string, CountForms>

/**
 * مدّة بالكلمات من ثوانٍ: 182 -> "3 دقائق وثانيتان"، 3600 -> "ساعة واحدة".
 * لمدّةٍ تُقرأ جملةً — «متوسط مدة التعبئة». تُقرَّب إلى ثانية، وتُسقط الأجزاء
 * الصفرية، وكل جزء بـformatCount فيطابق العددُ معدودَه. naf-terms.md §5.
 */
export function formatDuration(seconds: number): string {
  const total = Math.max(0, Math.round(seconds))
  const h = Math.floor(total / 3600)
  const m = Math.floor((total % 3600) / 60)
  const s = total % 60
  const parts: string[] = []
  if (h) parts.push(formatCount(h, COUNT_FORMS.hour))
  if (m) parts.push(formatCount(m, COUNT_FORMS.minute))
  if (s || parts.length === 0) parts.push(formatCount(s, COUNT_FORMS.second))
  return parts.join(" و")
}

/**
 * عدّاد بصيغة الساعة من ثوانٍ: 725 -> "12:05"، 3725 -> "1:02:05".
 * لعدّادٍ يتغيّر أمام القارئ — مؤقّت الاختبار — لا لجملة. يُعزل بـ<bdi>
 * ويأخذ الأرقام الجدولية (tabular-nums) فلا يرتجّ عرضه كل ثانية.
 */
export function formatClock(seconds: number): string {
  const total = Math.max(0, Math.floor(seconds))
  const h = Math.floor(total / 3600)
  const m = Math.floor((total % 3600) / 60)
  const s = total % 60
  const two = (n: number) => String(n).padStart(2, "0")
  return h ? `${h}:${two(m)}:${two(s)}` : `${two(m)}:${two(s)}`
}

const COORDINATE_FORMAT = new Intl.NumberFormat("en-US", {
  minimumFractionDigits: 5,
  maximumFractionDigits: 5,
  useGrouping: false,
})

/**
 * إحداثيات بخمس منازل (نحو متر واحد)، العرض ثم الطول:
 * (24.7136, 46.6753) -> "24.71360, 46.67530". تُعزل كاملةً بـ<bdi>
 * بعد «الإحداثيات:».
 */
export function formatCoordinates(latitude: number, longitude: number): string {
  // ما يُقرَّب إلى الصفر يُكتب صفراً لا «-0.00000».
  const one = (v: number) => COORDINATE_FORMAT.format(v).replace(/^-(?=0\.0+$)/, "")
  return `${one(latitude)}, ${one(longitude)}`
}

/**
 * نسبة مئوية من قيمتها بالمئة لا كسراً: 20.4 -> "20.4%"، و20 -> "20%".
 * منزلةٌ عشرية واحدة في أقصى حدّ، والعلامة ملاصقة بعد الرقم — naf-terms.md
 * §٥ «النسب المئوية». تُعزل في الواجهة كاملةً بـ<bdi> مع علامتها.
 */
export function formatPercent(value: number): string {
  // ما يُقرَّب إلى الصفر يُكتب صفراً لا «-0»: -0.04 -> "0%".
  return `${PERCENT_FORMAT.format(value).replace(/^-(?=0$)/, "")}%`
}

/** ميلادي: "2026/07/26" */
export function formatDate(value: Date | string | number): string {
  const { year, month, day } = zoned(value)
  return `${year}/${month}/${day}`
}

/** هجري أم القرى: "1448/02/11 هـ" */
export function formatHijriDate(value: Date | string | number): string {
  const parts = hijriFormat.formatToParts(toDate(value))
  const get = (type: string) => parts.find((part) => part.type === type)?.value ?? ""
  return `${get("year")}/${get("month")}/${get("day")} هـ`
}

/** المزدوج: الميلادي أولاً ثم الهجري بين قوسين */
export function formatDualDate(value: Date | string | number): string {
  return `${formatDate(value)} (${formatHijriDate(value)})`
}

/**
 * الشهر والسنة لعناوين التقويم ومنتقي التاريخ: "2026/07".
 *
 * مشتقّة من الصيغة الميلادية المعتمدة بحذف اليوم — ليست صيغة جديدة.
 * أسماء الأشهر العربية ليست صيغة معتمدة لعرض قيمة تاريخ.
 */
export function formatMonth(value: Date | string | number): string {
  const { year, month } = zoned(value)
  return `${year}/${month}`
}

/**
 * مفتاح يوم للبيانات لا للعرض: "2026-12-04" بالتوقيت المعتمد.
 *
 * لتجميع السجلّات باليوم، ومفاتيح التخزين، ومقارنة «اليوم» في الخادم —
 * حيث يحتاج الكود يوم الرياض لا يوم UTC. لا يظهر للقارئ: العرض
 * `formatDate`. يُرتَّب نصّاً ترتيبه زمنياً.
 */
export function formatDateKey(value: Date | string | number): string {
  const { year, month, day } = zoned(value)
  return `${year}-${month}-${day}`
}

const WEEKDAYS = ["الأحد", "الاثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"] as const

/**
 * اسم اليوم من الأسبوع: "الجمعة".
 *
 * بحسب التوقيت المعتمد لا توقيت الجهاز — يومُ عملٍ في الحادية عشرة ليلاً
 * بالرياض لا يصير اليوم التالي على خادمٍ بتوقيت UTC. والأسماء السبعة ثابتة
 * هنا لا من Intl: تختلف كتابتها بين محرّكات (الإثنين/الاثنين)، والقاموس
 * يسجّل صيغة واحدة. يسبق التاريخ في سطرٍ مثل «الجمعة 2026/12/04».
 */
export function formatWeekday(value: Date | string | number): string {
  const { year, month, day } = zoned(value)
  return WEEKDAYS[new Date(Date.UTC(Number(year), Number(month) - 1, Number(day))).getUTCDay()] ?? ""
}

/** نظام ٢٤ ساعة: "14:30" */
export function formatTime(value: Date | string | number): string {
  const { hour, minute } = zoned(value)
  return `${hour}:${minute}`
}


/**
 * عنوان تجميع قائمة زمنية: "اليوم" · "أمس" · "2026/07/26"
 *
 * تسميةُ واجهةٍ لا قيمةُ تاريخ — المسجَّل في naf-terms.md §٥ «عناوين تجميع
 * القوائم الزمنية». والتاريخ داخل الصفّ يبقى على `formatDate` ولا يُستبدل
 * بهذا العنوان.
 *
 * واثنان لا ثالث لهما: «قبل يومين» وأخواتها تفرض على قارئها حساباً ليعرف
 * اليوم المقصود، وما بعد الأمس يُكتب تاريخاً صريحاً.
 *
 * والمقارنة بحدود اليوم المحلّي لا بفارق ٢٤ ساعة: رسالةٌ عند منتصف الليل
 * وأخرى بعده بدقيقة يومان مختلفان وإن لم يفصل بينهما إلا دقيقة.
 */
export function formatDayHeading(value: Date | string | number, now: Date = new Date()): string {
  // اليوم بحسب التوقيت المعتمد لا بحسب الجهاز: منتصف الليل في الرياض.
  const dayNumber = (d: Date | string | number) => {
    const { year, month, day } = zoned(d)
    return Date.UTC(Number(year), Number(month) - 1, Number(day)) / 86_400_000
  }
  const days = dayNumber(now) - dayNumber(value)
  if (days === 0) return "اليوم"
  if (days === 1) return "أمس"
  return formatDate(value)
}

/** الجوال السعودي: "+966 5X XXX XXXX" */
export function formatPhone(value: string): string {
  const digits = value.replace(/\D/g, "").replace(/^00966|^966|^0/, "")
  if (digits.length !== 9) return value
  return `+966 ${digits.slice(0, 2)} ${digits.slice(2, 5)} ${digits.slice(5)}`
}

/** الميلادي مع الوقت: "2026/07/26 14:30" */
export function formatDateTime(value: Date | string | number): string {
  return `${formatDate(value)} ${formatTime(value)}`
}
