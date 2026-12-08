// دوال المظهر وأنواعه — بلا "use client"، فتُستدعى من الخادم ومن المتصفّح.
//
// لماذا ملفٌّ مستقل: مكوّنا `naf-theme-toggle` و`naf-appearance` ملفّا عميل،
// وNext.js يرفض استدعاء دالةٍ مصدَّرة من ملف عميل داخل مكوّن خادم («Attempted
// to call X() from the server but X is on the client») فتسقط الصفحة بخطأ 500.
// والعقد في docs/naf-appearance.md يطلب قراءة السجلّ في الخادم قبل أول رسم،
// فما يُقرأ هناك يجب أن يكون هنا. المكوّنان يعيدان تصدير ما هنا، فالاستيراد
// القديم منهما يبقى صالحاً في المتصفّح — لكن الخادم يستورد من هنا وحده.
//
// ثلاثة أصناف:
//   للخادم والمتصفّح  الأنواع، DEFAULT_APPEARANCE، isThemeChoice،
//                     parseAppearance، APPEARANCE_BOOT_SCRIPT
//   للمتصفّح وحده     readThemeChoice، applyThemeChoice، readCachedAppearance،
//                     applyAppearance، commitTheme، syncAccountAppearance،
//                     applySnapshotAppearance، flushPendingTheme — تلمس window
//                     وdocument عند استدعائها، فاستيرادها في الخادم آمن
//                     واستدعاؤها هناك خطأ.

export type ThemeChoice = "system" | "light" | "dark"
export type GlassLevel = "light" | "medium" | "clear"
export type BackdropPalette = "mint" | "sunset" | "violet" | "neutral"

export interface AppearancePrefs {
  /** الوضع — من مُبدِّل قائمة الحساب، لا من إعدادات المركز. */
  theme: ThemeChoice
  glass: GlassLevel
  backdrop: BackdropPalette
  /** حركة الخلفية. */
  motion: boolean
}

export const DEFAULT_APPEARANCE: AppearancePrefs = {
  theme: "system",
  glass: "clear",
  backdrop: "mint",
  motion: true,
}

const THEME_KEY = "naf-theme"
const CACHE_KEY = "naf-appearance"

export function isThemeChoice(v: unknown): v is ThemeChoice {
  return v === "system" || v === "light" || v === "dark"
}

function isGlass(v: unknown): v is GlassLevel {
  return v === "light" || v === "medium" || v === "clear"
}

function isBackdrop(v: unknown): v is BackdropPalette {
  return v === "mint" || v === "sunset" || v === "violet" || v === "neutral"
}

const RECORD_KEYS = ["theme", "glass", "backdrop", "motion"] as const

function isPlainRecord(v: unknown): v is Record<string, unknown> {
  return !!v && typeof v === "object" && !Array.isArray(v)
}

/**
 * يعيد السجلّ نفسه من أيّ شكلٍ يصل: السجلّ مباشرةً (الحقل `appearance` في رمز
 * الدخول)، أو في غلاف `{ appearance: {...} }` (ردّ `GET /api/appearance` في
 * المركز). ردٌّ لا يحمل أيّ حقلٍ من الأربعة — `{ ok: false }` أو جسمٌ فارغ —
 * ليس سجلّاً فيعيد null. كانت المنصات تمرّر الغلاف إلى parseAppearance فيقرأ
 * كل حقلٍ غائباً ويعيد الافتراضي «يتبع النظام»: فيمحو كل قراءةٍ اختيار القارئ.
 */
function unwrapAppearance(value: unknown): Record<string, unknown> | null {
  if (!isPlainRecord(value)) return null
  if (RECORD_KEYS.some((k) => k in value)) return value
  return isPlainRecord(value.appearance) ? unwrapAppearance(value.appearance) : null
}

/**
 * يقرأ الاختيار كما خزّنه الحساب أو المتصفّح. ما نقص أو لم يُعرف يأخذ
 * الافتراضي — قيمةٌ من إصدارٍ أحدث لا تكسر منصةً أقدم. آمنة في الخادم.
 */
export function parseAppearance(value: unknown): AppearancePrefs {
  const v = (unwrapAppearance(value) ?? {}) as Record<string, unknown>
  return {
    theme: isThemeChoice(v.theme) ? v.theme : DEFAULT_APPEARANCE.theme,
    glass: isGlass(v.glass) ? v.glass : DEFAULT_APPEARANCE.glass,
    backdrop: isBackdrop(v.backdrop) ? v.backdrop : DEFAULT_APPEARANCE.backdrop,
    motion: typeof v.motion === "boolean" ? v.motion : DEFAULT_APPEARANCE.motion,
  }
}

/** للمتصفّح: الوضع المحفوظ — «يتبع النظام» إن لم يوجد أو تعذّر التخزين. */
export function readThemeChoice(): ThemeChoice {
  try {
    const v = window.localStorage.getItem(THEME_KEY)
    return v === "light" || v === "dark" ? v : "system"
  } catch {
    return "system"
  }
}

// متابعة النظام على مستوى الصفحة لا المكوّن: المُبدِّل داخل قائمةٍ لا تُركَّب
// إلا مفتوحة، فمتابعةٌ في المكوّن تموت بإغلاقها.
let stopWatchingSystem: (() => void) | null = null

/** للمتصفّح: يطبّق الوضع على عنصر الجذر ويحفظه نسخةً في المتصفّح. */
export function applyThemeChoice(choice: ThemeChoice): void {
  const root = document.documentElement
  const mq = window.matchMedia("(prefers-color-scheme: dark)")
  const dark = choice === "dark" || (choice === "system" && mq.matches)
  root.classList.toggle("dark", dark)
  stopWatchingSystem?.()
  stopWatchingSystem = null
  if (choice === "system") {
    const onChange = () => root.classList.toggle("dark", mq.matches)
    mq.addEventListener("change", onChange)
    stopWatchingSystem = () => mq.removeEventListener("change", onChange)
  }
  try {
    if (choice === "system") window.localStorage.removeItem(THEME_KEY)
    else window.localStorage.setItem(THEME_KEY, choice)
  } catch {
    /* التخزين غير متاح — يبقى الاختيار لهذه الجلسة */
  }
}

/**
 * للمتصفّح: الاختيار المحفوظ في هذا المتصفّح — أو الافتراضي. والوضع من نسخة
 * المُبدِّل (`naf-theme`) لا من نسخة الإعدادات: نسختان للقيمة نفسها تفترقان.
 */
export function readCachedAppearance(): AppearancePrefs {
  let cached: unknown = null
  try {
    cached = JSON.parse(window.localStorage.getItem(CACHE_KEY) ?? "null")
  } catch {
    // تخزينٌ محجوب أو قيمة تالفة — الافتراضي.
  }
  return { ...parseAppearance(cached), theme: readThemeChoice() }
}

/**
 * للمتصفّح: يطبّق السجلّ كلّه — الوضع والزجاج والألوان والحركة — ويحفظ نسخةً
 * في المتصفّح. تستدعيه المنصة عند التحميل بما في الحساب، وعند العودة إلى
 * الصفحة (`visibilitychange`) بعد قراءة الحساب ثانيةً: قارئٌ غيّر الوضع في
 * منصةٍ أخرى ثم عاد إلى هذه يجدها على اختياره الجديد.
 */
export function applyAppearance(prefs: AppearancePrefs): void {
  const root = document.documentElement
  applyThemeChoice(prefs.theme)
  root.dataset.glass = prefs.glass
  root.dataset.backdrop = prefs.backdrop
  if (prefs.motion) delete root.dataset.backdropMotion
  else root.dataset.backdropMotion = "off"
  try {
    const { theme: _theme, ...rest } = prefs
    window.localStorage.setItem(CACHE_KEY, JSON.stringify(rest))
  } catch {
    // تخزينٌ محجوب — يبقى الاختيار لهذه الصفحة، والحساب يعيده في الزيارة التالية.
  }
}

// ───────────────────────── كتابة الوضع وقراءته من الحساب ─────────────────────────
//
// لماذا هذا القسم: الحساب وحده مصدر الوضع، والكتابة إليه تجري في الخلفية. لو
// فشلت الكتابة (ردٌّ 4xx/5xx لا يرفض `fetch`، وانقطاعٌ، ومركزٌ بطيء) أو لم
// تصل بعد، فأيّ قراءةٍ تالية تعيد القيمة القديمة وتمحو اختيار القارئ: يفتح
// قسماً في المنصة فيجدها رجعت. وبالمثل اللقطة داخل رمز الدخول: قيمةٌ ثابتة
// وقت الإصدار، تغلب اختياراً أحدث منها إن طُبّقت عند كل تركيب.
//
// فالاختيار الذي لم يقرّه الحساب بعد يبقى «معلّقاً» في المتصفّح ويغلب القراءة
// حتى يقرّه الحساب، وتُعاد كتابته. وليست هذه نسخةً خاصة بالمنصة: هي طابور
// كتابةٍ يُمحى بإقرار الحساب، وينتهي بالمهلة فيعود الحساب سيّداً.

/** يكتب الوضع إلى الحساب عبر خادم المنصة، ويعيد true إن أقرّ الحساب الكتابة. */
export type ThemeWriter = (theme: ThemeChoice) => Promise<boolean>

const PENDING_KEY = "naf-theme-pending"
/** مهلة اختيارٍ لم يقرّه الحساب: بعدها يعود الحساب سيّداً. */
const PENDING_TTL_MS = 10 * 60 * 1000
/** بعد الإقرار تبقى حمايةٌ قصيرة من قراءةٍ أُرسلت قبل الكتابة ووصلت بعدها. */
const ACKED_GRACE_MS = 60 * 1000

interface PendingTheme {
  theme: ThemeChoice
  at: number
  /** وقت إقرار الحساب — غيابه يعني أنه لم يُقَرّ بعد. */
  acked?: number
}

function readPending(): PendingTheme | null {
  try {
    const raw = window.localStorage.getItem(PENDING_KEY)
    if (raw === null) return null
    const v = JSON.parse(raw) as Partial<PendingTheme> | null
    if (v && isThemeChoice(v.theme) && typeof v.at === "number") {
      const now = Date.now()
      const live =
        typeof v.acked === "number" ? now - v.acked < ACKED_GRACE_MS : now - v.at < PENDING_TTL_MS
      if (live) return { theme: v.theme, at: v.at, acked: v.acked }
    }
    window.localStorage.removeItem(PENDING_KEY)
  } catch {
    // تخزينٌ محجوب أو قيمة تالفة — لا اختيار معلّق.
  }
  return null
}

function storePending(p: PendingTheme): void {
  try {
    window.localStorage.setItem(PENDING_KEY, JSON.stringify(p))
  } catch {
    // تخزينٌ محجوب — يعمل الإرسال بلا حماية، كما كان.
  }
}

let flushing: Promise<void> | null = null

async function runFlush(write: ThemeWriter): Promise<void> {
  // حلقةٌ قصيرة: إن استُبدل المعلّق بأحدث أثناء الإرسال أُرسل الأحدث.
  for (let i = 0; i < 3; i += 1) {
    const p = readPending()
    if (!p || p.acked !== undefined) return
    let ok = false
    try {
      ok = await write(p.theme)
    } catch {
      ok = false
    }
    if (!ok) return
    const cur = readPending()
    if (cur && cur.at === p.at) {
      storePending({ ...cur, acked: Date.now() })
      return
    }
  }
}

/**
 * للمتصفّح: يرسل الاختيار المعلّق إن وُجد. تستدعيه المنصة عند التركيب وعند
 * العودة إلى الصفحة؛ فشلُه لا يرمي، ويبقى الاختيار معلّقاً للمحاولة التالية.
 */
export function flushPendingTheme(write: ThemeWriter): Promise<void> {
  if (!flushing) {
    flushing = runFlush(write).finally(() => {
      flushing = null
    })
  }
  return flushing
}

/**
 * للمتصفّح: القارئ اختار وضعاً. يُطبَّق فوراً ويُعلَّق ثم يُكتب؛ وإن فشلت
 * الكتابة بقي مطبّقاً وأُعيدت المحاولة. تعيد السجلّ المطبَّق لتحفظه المنصة في
 * حالة الواجهة.
 */
export function commitTheme(
  prefs: AppearancePrefs,
  theme: ThemeChoice,
  write: ThemeWriter,
): AppearancePrefs {
  const next = { ...prefs, theme }
  storePending({ theme, at: Date.now() })
  applyAppearance(next)
  void flushPendingTheme(write)
  return next
}

/**
 * للمتصفّح: يطبّق ما قرأته المنصة من الحساب. القيمة التي ليست كائناً (ردٌّ
 * ناقص أو فارغ) تُهمَل — لا تُحوَّل إلى الافتراضي فتمحو الوضع. وإن كان في
 * المتصفّح اختيارٌ لم يقرّه الحساب فهو الأحدث: يبقى مطبّقاً وتُعاد كتابته.
 * تعيد السجلّ المطبَّق، أو null إن لم يُطبَّق شيء.
 */
export function syncAccountAppearance(account: unknown, write: ThemeWriter): AppearancePrefs | null {
  if (!unwrapAppearance(account)) return null
  const prefs = parseAppearance(account)
  const pending = readPending()
  if (!pending) {
    applyAppearance(prefs)
    return prefs
  }
  if (prefs.theme === pending.theme) {
    // الحساب لحق به. إن لم يكن أُقرّ بعد فقد أقرّته القراءة نفسها.
    storePending({ ...pending, acked: pending.acked ?? Date.now() })
    applyAppearance(prefs)
    return prefs
  }
  const kept = { ...prefs, theme: pending.theme }
  applyAppearance(kept)
  if (pending.acked === undefined) void flushPendingTheme(write)
  return kept
}

/**
 * للمتصفّح: اللقطة داخل رمز الدخول. هي قيمةٌ وقت الإصدار لا مصدر: تُطبَّق
 * مرّةً لمتصفّحٍ لا نسخة فيه (أول زيارة) لتفادي وميض الافتراضي، وما سوى ذلك
 * تغلبه النسخة المحفوظة والقراءة الحيّة. تعيد السجلّ المطبَّق أو null.
 */
export function applySnapshotAppearance(snapshot: unknown): AppearancePrefs | null {
  if (!unwrapAppearance(snapshot)) return null
  try {
    if (window.localStorage.getItem(CACHE_KEY) !== null) return null
  } catch {
    // تخزينٌ محجوب — لا نسخة تغلبها، فتُطبَّق.
  }
  const prefs = parseAppearance(snapshot)
  applyAppearance(prefs)
  return prefs
}

/**
 * سطرٌ يوضع في `<head>` قبل أي CSS يُرسم: يطبّق النسخة المحفوظة قبل الرسم
 * الأول، فلا تظهر اللوحة الافتراضية لحظةً ثم تتبدّل. والمنصة بعده تطبّق ما
 * في الحساب إن اختلف. ثابتٌ نصّي، آمن في الخادم.
 *
 * @example
 *   <script dangerouslySetInnerHTML={{ __html: APPEARANCE_BOOT_SCRIPT }} />
 */
export const APPEARANCE_BOOT_SCRIPT = `try{var t=localStorage.getItem("${THEME_KEY}");if(t==="dark"||(t!=="light"&&matchMedia("(prefers-color-scheme: dark)").matches))document.documentElement.classList.add("dark")}catch(e){}try{var a=JSON.parse(localStorage.getItem("${CACHE_KEY}")||"null");if(a){var r=document.documentElement;if(a.glass)r.dataset.glass=a.glass;if(a.backdrop)r.dataset.backdrop=a.backdrop;if(a.motion===false)r.dataset.backdropMotion="off"}}catch(e){}`
