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
//                     applyAppearance — تلمس window وdocument عند استدعائها،
//                     فاستيرادها في الخادم آمن واستدعاؤها هناك خطأ.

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

/**
 * يقرأ الاختيار كما خزّنه الحساب أو المتصفّح. ما نقص أو لم يُعرف يأخذ
 * الافتراضي — قيمةٌ من إصدارٍ أحدث لا تكسر منصةً أقدم. آمنة في الخادم.
 */
export function parseAppearance(value: unknown): AppearancePrefs {
  const v = (value && typeof value === "object" ? value : {}) as Record<string, unknown>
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

/**
 * سطرٌ يوضع في `<head>` قبل أي CSS يُرسم: يطبّق النسخة المحفوظة قبل الرسم
 * الأول، فلا تظهر اللوحة الافتراضية لحظةً ثم تتبدّل. والمنصة بعده تطبّق ما
 * في الحساب إن اختلف. ثابتٌ نصّي، آمن في الخادم.
 *
 * @example
 *   <script dangerouslySetInnerHTML={{ __html: APPEARANCE_BOOT_SCRIPT }} />
 */
export const APPEARANCE_BOOT_SCRIPT = `try{var t=localStorage.getItem("${THEME_KEY}");if(t==="dark"||(t!=="light"&&matchMedia("(prefers-color-scheme: dark)").matches))document.documentElement.classList.add("dark")}catch(e){}try{var a=JSON.parse(localStorage.getItem("${CACHE_KEY}")||"null");if(a){var r=document.documentElement;if(a.glass)r.dataset.glass=a.glass;if(a.backdrop)r.dataset.backdrop=a.backdrop;if(a.motion===false)r.dataset.backdropMotion="off"}}catch(e){}`
