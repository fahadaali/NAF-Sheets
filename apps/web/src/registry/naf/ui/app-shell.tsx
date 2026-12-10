"use client"

import * as React from "react"
import { createPortal } from "react-dom"
import { ChevronDown, ChevronLeft, Grip, House, LogOut, Menu, PanelRight } from "lucide-react"

import { cn } from "@/registry/naf/lib/utils"
import { PlatformIcon } from "@/registry/naf/ui/platform-icon"
import { PlatformSwitch } from "@/registry/naf/ui/platform-switch"
import { ThemeToggle, type ThemeChoice } from "@/registry/naf/ui/theme-toggle"

// هيكل ناف الموحّد بطبقاته الثلاث (naf-terms.md §٢):
//   Rail     — شريط المنصات: «في أيّ منصة أنا؟» — سطحٌ عميق في جهة البداية.
//   Sidebar  — لوحة الأقسام: «في أيّ قسم؟» — زجاج، تُطوى على الحاسب.
//   AppMain  — مساحة العمل: «ماذا أفعل هنا؟» — زجاج، فيها الترويسة والمحتوى.
// وعلى الجوال ينزل الشريط أسفل الشاشة، وتُفتح اللوحة ورقةً من «القائمة».
//
// المكوّن لا يحمل أنماطه: كلها في naf-app-shell.css. والسبب أن المنصات
// الخمس ليست على تقنية واحدة — ثلاثٌ منها تكتب CSS خاماً أو HTML ثابتاً
// ولا تستهلك React أصلاً. فلو حمل المكوّن أصنافه لَانقسم الهيكل نسختين
// تتباعدان، وهو الانحراف الذي وقع أوّل مرّة.
//
// التنقّل لا يُفرض هنا: كل منصة على موجّهها (react-router أو next/link)،
// فتُصدَّر `navLinkClassName` وتَبني المنصة رابطها بموجّهها. فرضُ موجّهٍ
// واحد كان سيمنع المنصات الثلاث الباقية من استهلاك الهيكل.
//
// المصطلحات من naf-terms.md والأيقونات من naf-icons.md.

const TERMS = {
  menu: "القائمة",
  breadcrumb: "مسار التنقّل",
  account: "الحساب",
  signOut: "تسجيل الخروج",
  appearance: "المظهر",
  /** أوّل شريط المنصات، إلى شبكة المركز — naf-terms.md §٢. */
  allPlatforms: "كل المنصات",
  /** تسمية شريط المنصات لقارئ الشاشة — لا «المنصات» (§٢). */
  rail: "منصات ناف",
  /** تسمية لوحة الأقسام لقارئ الشاشة. */
  panel: "أقسام المنصة",
  collapsePanel: "طيّ اللوحة",
  expandPanel: "إظهار اللوحة",
  /** حسابٌ بلا اسم مسجَّل. لا البريد مكانه — naf-terms.md §١٠. */
  noName: "مستخدم",
  /** رابط التخطّي، أوّل ما يبلغه المفتاح Tab — naf-terms.md. */
  skipToContent: "تخطٍّ إلى المحتوى",
}

/* ── حالة الدرج ── */

interface ShellContextValue {
  /** الورقة على الجوال. */
  open: boolean
  setOpen: (value: boolean) => void
  /** طيّ اللوحة على الحاسب. */
  collapsed: boolean
  setCollapsed: (value: boolean) => void
}

// الطيّ اختيار القارئ لا حالُ صفحة: يبقى بين الصفحات وبين الزيارات، وإلا
// عادت اللوحة مع كل نقرة في منصةٍ تُحمَّل صفحاتها من الخادم.
const COLLAPSED_KEY = "naf-panel-collapsed"

/**
 * ملف التعريف الذي يحمل طيّ اللوحة إلى الخادم. منصةٌ ترسم صفحاتها على
 * الخادم تقرؤه وتمرّر `defaultCollapsed` فتخرج الصفحة مطويّةً من أوّل رسم.
 *
 * @example
 *   // Next.js، في layout على الخادم
 *   const collapsed = (await cookies()).get(PANEL_COLLAPSED_COOKIE)?.value === "1"
 *   <AppShell defaultCollapsed={collapsed}>
 */
export const PANEL_COLLAPSED_COOKIE = COLLAPSED_KEY

const ShellContext = React.createContext<ShellContextValue | null>(null)

export function useShell(): ShellContextValue {
  const ctx = React.useContext(ShellContext)
  if (!ctx) throw new Error("useShell تُستدعى داخل AppShell وحدها")
  return ctx
}

export interface AppShellProps extends React.HTMLAttributes<HTMLDivElement> {
  /**
   * ارتفاع الشاشة لا ارتفاع المحتوى — للمنصات التي تمرّر شاشاتها
   * بنفسها (`AppContent flush`). تركُها يجعل الصفحة تمتدّ بطول محتواها.
   */
  fixed?: boolean
  /**
   * طيّ اللوحة كما يعرفه الخادم من `PANEL_COLLAPSED_COOKIE`. يُمرَّر فلا
   * تُرسم اللوحة مفتوحةً ثم تنطوي. تركُه يعني القراءة من المتصفّح بعد التركيب.
   */
  defaultCollapsed?: boolean
}

// على الخادم لا رسم يُسبق، وuseLayoutEffect فيه يُنذر بلا فائدة.
const useIsomorphicLayoutEffect =
  typeof window === "undefined" ? React.useEffect : React.useLayoutEffect

/** هدف رابط التخطّي. منصةٌ تعطي `AppContent` معرّفاً آخر تفقد الرابط. */
const CONTENT_ID = "naf-content"

export const AppShell = React.forwardRef<HTMLDivElement, AppShellProps>(
  ({ fixed = false, defaultCollapsed, className, children, ...props }, ref) => {
    const [open, setOpen] = React.useState(false)
    const [collapsed, setCollapsedState] = React.useState(defaultCollapsed ?? false)

    // يُقرأ بعد التركيب لا قبله: الخادم لا يعرف التخزين المحلي، والقراءة
    // في الحالة الأولى تُخالف بين ما رسمه الخادم وما يرسمه المتصفّح.
    // وقبل الرسم لا بعده (layout effect): شاشةٌ يركّبها المتصفّح لا تُرسم
    // اللوحة فيها مفتوحةً ثم تنطوي. وما رسمه الخادم يبقى ظاهراً لحظةً حتى
    // يكتمل الربط — ولذلك ملف التعريف و`defaultCollapsed`: ما عرفه الخادم
    // لا يُعاد قراءته هنا.
    useIsomorphicLayoutEffect(() => {
      if (defaultCollapsed !== undefined) return
      try {
        setCollapsedState(window.localStorage.getItem(COLLAPSED_KEY) === "1")
      } catch {
        // تخزينٌ محجوب (تصفّح خاص) — تبقى اللوحة ظاهرة، ولا خطأ يُعرض.
      }
      // يُقرأ مرّة عند التركيب، ولا يتبع تغيّر `defaultCollapsed` بعده.
    }, [])

    const setCollapsed = React.useCallback((value: boolean) => {
      setCollapsedState(value)
      try {
        window.localStorage.setItem(COLLAPSED_KEY, value ? "1" : "0")
      } catch {
        // كما أعلاه
      }
      // سنة، وللموقع كلّه: الطيّ اختيارٌ للقارئ لا لصفحة.
      document.cookie = `${PANEL_COLLAPSED_COOKIE}=${value ? "1" : "0"}; path=/; max-age=31536000; samesite=lax`
    }, [])

    // Esc يغلق الدرج. الحجاب يُغلقه بالنقر، ولوحة المفاتيح تحتاج مخرجاً
    // مثله — ودرجٌ لا يُغلق إلا بالفأرة يحبس من لا يستعملها.
    // وEsc واحدٌ يغلق طبقةً واحدة: قائمةٌ مفتوحة داخل الدرج (قائمة «المزيد»
    // في صفّ سجلّ) تأخذه أوّلاً وتمنع افتراضيّه، فلا يُغلق الدرج معها.
    React.useEffect(() => {
      if (!open) return
      const onKey = (e: KeyboardEvent) => {
        if (e.key !== "Escape" || e.defaultPrevented) return
        if ((e.target as Element | null)?.closest?.('[role="menu"]')) return
        setOpen(false)
      }
      document.addEventListener("keydown", onKey)
      return () => document.removeEventListener("keydown", onKey)
    }, [open])

    // التركيز يتبع الورقة: يدخلها عند فتحها، ويعود إلى زرّ القائمة عند
    // إغلاقها. بدونه يفتح قارئ لوحة المفاتيح الورقة ويبقى تركيزه في الصفحة
    // خلف الحجاب، ويُغلقها فيضيع تركيزه إلى أوّل الصفحة.
    // والورقة مفتوحةً لا يُبلَغ ما خلفها: الشريط والمساحة خامدان (inert)
    // فلا يخرج إليهما Tab ولا يقرؤهما قارئ الشاشة، والحجاب وحده يبقى
    // ليُغلقها النقرُ عليه. ويُرفع الخمود قبل أن يعود التركيز إلى الزرّ.
    React.useEffect(() => {
      if (!open) return
      const sheet = document.getElementById("naf-sidebar")
      const shell = sheet?.parentElement
      if (!shell?.classList.contains("naf-shell")) return
      const others = Array.from(shell.children).filter(
        (el): el is HTMLElement =>
          el instanceof HTMLElement && el !== sheet && !el.classList.contains("naf-backdrop")
      )
      others.forEach((el) => (el.inert = true))
      return () => others.forEach((el) => (el.inert = false))
    }, [open])

    const wasOpen = React.useRef(false)
    React.useEffect(() => {
      if (open) {
        wasOpen.current = true
        const sheet = document.getElementById("naf-sidebar")
        sheet?.querySelector<HTMLElement>("a[href], button:not([disabled])")?.focus()
        return
      }
      if (!wasOpen.current) return
      wasOpen.current = false
      const active = document.activeElement
      if (!active || active === document.body || active.closest("#naf-sidebar")) {
        document.querySelector<HTMLElement>(".naf-menu-btn")?.focus()
      }
    }, [open])

    // تمرير الخلفية يُوقف والدرج مفتوح: بدونه يمرّر الإصبعُ الصفحةَ تحت
    // الدرج فيبدو أن اللمس أخطأ هدفه.
    React.useEffect(() => {
      if (!open) return
      const previous = document.body.style.overflow
      document.body.style.overflow = "hidden"
      return () => {
        document.body.style.overflow = previous
      }
    }, [open])

    return (
      <ShellContext.Provider value={{ open, setOpen, collapsed, setCollapsed }}>
        <div
          ref={ref}
          className={cn(
            "naf-shell",
            fixed && "naf-shell--fixed",
            collapsed && "is-panel-collapsed",
            className
          )}
          {...props}
        >
          {/* أوّل ما يبلغه المفتاح Tab: يتجاوز الشريط واللوحة إلى المحتوى.
              مخفيّ حتى يُركَّز، وهدفه `AppContent` بمعرّفه. */}
          <a href={`#${CONTENT_ID}`} className="naf-skip-link">
            {TERMS.skipToContent}
          </a>
          {children}
        </div>
      </ShellContext.Provider>
    )
  }
)
AppShell.displayName = "AppShell"

/* ── شريط المنصات ── */

/** منصةٌ في الشريط — كما يعيدها المركز في `GET /api/rail` (العقد في docs/naf-rail.md). */
export interface RailPlatform {
  id: string
  /** الاسم كما سجّله مسؤول النظام. */
  name: string
  href: string
  /** مفتاح الأيقونة من المجموعة المغلقة — فارغاً تظهر حروف الاسم. */
  icon?: string | null
}

export interface RailItemProps extends React.AnchorHTMLAttributes<HTMLAnchorElement> {
  /** الاسم: تسمية الرابط وتلميحه، وعلى الجوال نصٌّ تحت الأيقونة. */
  label: string
  /** الأيقونة من الخريطة المسجّلة. */
  icon: React.ReactNode
  current?: boolean
}

/** يضع ارتفاع التلميح من موضع الخانة — التلميح fixed، انظر الأنماط. */
function placeTip(e: React.SyntheticEvent<HTMLElement>) {
  const rect = e.currentTarget.getBoundingClientRect()
  e.currentTarget.style.setProperty("--naf-tip-y", `${rect.top + rect.height / 2}px`)
}

/**
 * خانةٌ في الشريط: رابطٌ بأيقونة، واسمُه تسميته وتلميحه.
 * لبنود نهاية الشريط (المظهر، الإعدادات، الإشعارات) ولما يبنيه `Rail`.
 */
export const RailItem = React.forwardRef<HTMLAnchorElement, RailItemProps>(
  ({ label, icon, current = false, className, onPointerEnter, onFocus, ...props }, ref) => (
    <a
      ref={ref}
      className={cn("naf-rail-item", className)}
      aria-label={label}
      aria-current={current ? "page" : undefined}
      onPointerEnter={(e) => {
        placeTip(e)
        onPointerEnter?.(e)
      }}
      onFocus={(e) => {
        placeTip(e)
        onFocus?.(e)
      }}
      {...props}
    >
      {icon}
      <span className="naf-rail-tip" aria-hidden="true">
        {label}
      </span>
    </a>
  )
)
RailItem.displayName = "RailItem"

export interface RailProps extends React.HTMLAttributes<HTMLElement> {
  /**
   * عنوان شبكة المنصات في المركز (`AUTH_ISSUER`). فارغٌ — منصةٌ تعمل بلا
   * مركز — يعني أن «كل المنصات» لا تُعرض بدل أن تشير إلى لا مكان.
   */
  homeHref?: string | null
  /** المنصات المتاحة للقارئ، بترتيب لوحة الإدارة. لا يُعاد ترتيبها هنا. */
  platforms: RailPlatform[]
  /** معرّف المنصة التي يعمل فيها القارئ الآن. */
  currentId?: string
  /**
   * علامة ناف في رأس الشريط — تُخفى على الجوال. الشريط عميقٌ في الوضعين،
   * فالعلامة نسختها البيضاء دائماً: `<NafLogo variant="mark" onSurface="deep" />`.
   */
  mark?: React.ReactNode
  /** نهاية الشريط: المظهر والإعدادات، والإشعارات على الجوال. */
  children?: React.ReactNode
}

/**
 * شريط المنصات. يُبنى من البيانات لا من الشيفرة: منصةٌ يضيفها مسؤول
 * النظام تظهر فيه بأيقونتها المختارة — أو بحروفها — بلا إصدار جديد.
 *
 * أعلاه ثابت وأسفله ثابت، والمنصات بينهما تتمرّر. وعلى الجوال يصير
 * شريطاً سفلياً بأربع خانات: كل المنصات، والمنصة الحالية، وما في نهايته.
 */
export const Rail = React.forwardRef<HTMLElement, RailProps>(
  ({ homeHref, platforms, currentId, mark, children, className, ...props }, ref) => {
    /* المنصة التي يجري الانتقال إليها. والتحويلة تنطلق بعد أول رسمٍ للطبقة
       لا في لحظة الضغط — إطاران، نحو ثلاثين جزءاً من الثانية، لا يُريان.

       كانت تنطلق في لحظة الضغط والرابط يبقى رابطاً، فتسابق الطبقةَ إلى
       الشاشة. وفي تطبيق ناف للآيفون — عرض ويبٍ واحد بجلسةٍ محفوظة — يصل
       التنقّل أسرع من المتصفّح، فكانت الصفحة الجديدة تُفتح قبل أن تُرسم
       الطبقة أصلاً، أو في منتصف حركتها. والانتظار بعدها لا يُطال: الطبقة
       تغطّي ما بقي منه كما كانت. قرارٌ من صاحب المشروع. */
    const [switchTo, setSwitchTo] = React.useState<string | null>(null)

    /* العودة بزرّ الرجوع تستعيد الصفحة من كاش المتصفّح والطبقة عليها، ولا
       شيء يزيلها — `pageshow` يقع في الاستعادة كما يقع في التحميل الأول. */
    React.useEffect(() => {
      const clear = () => setSwitchTo(null)
      window.addEventListener("pageshow", clear)
      return () => window.removeEventListener("pageshow", clear)
    }, [])

    /* «منصات ناف» على الجوال — قائمةٌ تمتدّ من الزرّ إلى الأعلى بعرضه.
       كشفٌ لا نافذة: الزرّ يفتحها ويغلقها، ولا غطاء يحجب الصفحة. ويغلقها
       أيضاً Esc والضغط خارجها واختيار منصة. */
    const [menuOpen, setMenuOpen] = React.useState(false)
    const menuRef = React.useRef<HTMLDivElement>(null)
    const menuButtonRef = React.useRef<HTMLButtonElement>(null)
    const menuId = React.useId()
    const hasOthers = platforms.some((p) => p.id !== currentId)

    function closeSheet() {
      setMenuOpen(false)
    }

    React.useEffect(() => {
      if (!menuOpen) return
      function onKey(event: KeyboardEvent) {
        if (event.key !== "Escape") return
        setMenuOpen(false)
        menuButtonRef.current?.focus()
      }
      function onPointer(event: PointerEvent) {
        if (!menuRef.current?.contains(event.target as Node)) setMenuOpen(false)
      }
      document.addEventListener("keydown", onKey)
      document.addEventListener("pointerdown", onPointer)
      return () => {
        document.removeEventListener("keydown", onKey)
        document.removeEventListener("pointerdown", onPointer)
      }
    }, [menuOpen])

    function onPlatformClick(
      id: string,
      href: string,
      event: React.MouseEvent<HTMLAnchorElement>
    ) {
      /* اللسان نفسه وحده: ضغطةٌ بزرّ آخر أو بمُعدِّل تفتح لساناً جديداً ويبقى
         القارئ هنا، وطبقةٌ تظهر له عندئذٍ لا شيء يزيلها. والمنصة المفتوحة
         نفسها لا انتقال إليها. */
      if (event.defaultPrevented || event.button !== 0) return
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
      if (id === currentId) return
      event.preventDefault()
      closeSheet()
      setSwitchTo(id)
      /* إطاران لا واحد: الأول يُرسم فيه ما كتبه React، والثاني يبدأ بعد أن
         بلغ ذلك الرسمُ الشاشة. فلا تبدأ التحويلة إلا والطبقة وحركتها قائمتان. */
      requestAnimationFrame(() =>
        requestAnimationFrame(() => window.location.assign(href))
      )
    }

    return (
      <nav ref={ref} className={cn("naf-rail", className)} aria-label={TERMS.rail} {...props}>
        <div className="naf-rail-start">
          {mark ? <div className="naf-rail-mark">{mark}</div> : null}
          {homeHref ? (
            <RailItem
              href={homeHref}
              label={TERMS.allPlatforms}
              icon={<House size={24} aria-hidden="true" />}
            />
          ) : null}
        </div>
        <div className="naf-rail-list">
          {platforms.map((platform) => (
            <RailItem
              key={platform.id}
              href={platform.href}
              label={platform.name}
              current={platform.id === currentId}
              icon={<PlatformIcon icon={platform.icon} name={platform.name} />}
              onClick={(event) => onPlatformClick(platform.id, platform.href, event)}
            />
          ))}
        </div>
        {children ? <div className="naf-rail-end">{children}</div> : null}

        {/* «منصات ناف» على الجوال وحده، آخرَ خانات الشريط السفلي: الشريط هناك
            لا يتّسع لخانةٍ لكل منصة. وعلى الحاسب المنصات في الشريط نفسه،
            فالخانة مخفيّة. ولا تظهر حين لا منصة أخرى يُنتقل إليها. */}
        {hasOthers ? (
          <div ref={menuRef} className="naf-rail-platforms">
            <button
              ref={menuButtonRef}
              type="button"
              className="naf-rail-item naf-rail-platforms-btn"
              aria-expanded={menuOpen}
              aria-controls={menuId}
              onClick={() => setMenuOpen((open) => !open)}
            >
              <Grip size={24} aria-hidden="true" />
              <span className="naf-rail-tip">{TERMS.rail}</span>
            </button>
            {/* يبقى في الشجرة مطويّاً لا مخفيّاً بـ`hidden`: الخروج حركةٌ
                تكتمل قبل أن يُخفى، والأنماط تتكفّل بذلك من `data-state`. */}
            <ul
              id={menuId}
              className="naf-rail-platforms-panel"
              aria-label={TERMS.rail}
              data-state={menuOpen ? "open" : "closed"}
            >
              {platforms.map((platform) => {
                const current = platform.id === currentId
                return (
                  <li key={platform.id}>
                    <a
                      href={platform.href}
                      className="naf-rail-platforms-item"
                      aria-current={current ? "page" : undefined}
                      onClick={(event) => {
                        if (current) {
                          event.preventDefault()
                          closeSheet()
                          return
                        }
                        onPlatformClick(platform.id, platform.href, event)
                      }}
                    >
                      <span className="naf-rail-platforms-icon">
                        <PlatformIcon icon={platform.icon} name={platform.name} />
                      </span>
                      <span className="naf-rail-platforms-name">{platform.name}</span>
                    </a>
                  </li>
                )
              })}
            </ul>
          </div>
        ) : null}

        {/* في ‎document.body‎ لا داخل الشريط: طبقةٌ مثبّتة تغطّي المنفذ كلَّه،
            وأبٌ ذو `filter` أو `transform` يجعلها تُقاس منه لا من المنفذ. */}
        {switchTo
          ? createPortal(
              <PlatformSwitch platforms={platforms} fromId={currentId} toId={switchTo} />,
              document.body
            )
          : null}
      </nav>
    )
  }
)
Rail.displayName = "Rail"

/* ── لوحة الأقسام ── */

export const Sidebar = React.forwardRef<HTMLElement, React.HTMLAttributes<HTMLElement>>(
  ({ className, children, onClick, ...props }, ref) => {
    const { open, setOpen } = useShell()
    return (
      <aside
        ref={ref}
        id="naf-sidebar"
        aria-label={TERMS.panel}
        // ورقةً على الجوال حوارٌ يحبس ما خلفه؛ لوحةً على الحاسب منطقةٌ عادية.
        role={open ? "dialog" : undefined}
        aria-modal={open ? true : undefined}
        className={cn("naf-sidebar", open && "is-open", className)}
        // اختيار قسمٍ من الورقة يغلقها — على الحاسب `open` لا تكون صادقة أصلاً.
        onClick={(e) => {
          if ((e.target as Element).closest("a")) setOpen(false)
          onClick?.(e)
        }}
        {...props}
      >
        {children}
      </aside>
    )
  }
)
Sidebar.displayName = "Sidebar"

export const SidebarHeader = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  ({ className, ...props }, ref) => (
    <div ref={ref} className={cn("naf-sidebar-header", className)} {...props} />
  )
)
SidebarHeader.displayName = "SidebarHeader"

export const SidebarNav = React.forwardRef<HTMLElement, React.HTMLAttributes<HTMLElement>>(
  ({ className, ...props }, ref) => (
    <nav ref={ref} className={cn("naf-sidebar-nav", className)} {...props} />
  )
)
SidebarNav.displayName = "SidebarNav"

export const SidebarFooter = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  ({ className, ...props }, ref) => (
    <div ref={ref} className={cn("naf-sidebar-footer", className)} {...props} />
  )
)
SidebarFooter.displayName = "SidebarFooter"

/** عنوان مجموعةٍ في اللوحة — «الأقسام»، «السجلّ». النصّ من naf-terms.md. */
export const SidebarGroupLabel = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  ({ className, ...props }, ref) => (
    <div ref={ref} className={cn("naf-nav-section", className)} {...props} />
  )
)
SidebarGroupLabel.displayName = "SidebarGroupLabel"

/**
 * عدّادٌ في نهاية صفّ القسم. يأخذ الرقم مُنسَّقاً من naf-format، ويعزل
 * اتجاهه هنا (§٨) فلا تنساه منصة.
 */
export function NavCount({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <span className={cn("naf-nav-count", className)}>
      <bdi>{children}</bdi>
    </span>
  )
}

/** صنف رابط التنقّل. المنصة تبنيه بموجّهها وتمرّر حالة النشاط. */
export function navLinkClassName(isActive?: boolean, className?: string): string {
  return cn("naf-nav-link", isActive && "is-active", className)
}

/* ── الترويسة ── */

export const AppHeader = React.forwardRef<HTMLElement, React.HTMLAttributes<HTMLElement>>(
  ({ className, ...props }, ref) => (
    <header ref={ref} className={cn("naf-header", className)} {...props} />
  )
)
AppHeader.displayName = "AppHeader"

export const HeaderStart = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  ({ className, ...props }, ref) => (
    <div ref={ref} className={cn("naf-header-start", className)} {...props} />
  )
)
HeaderStart.displayName = "HeaderStart"

export const HeaderEnd = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  ({ className, ...props }, ref) => (
    <div ref={ref} className={cn("naf-header-end", className)} {...props} />
  )
)
HeaderEnd.displayName = "HeaderEnd"

/** زرّ القائمة — لا يظهر إلا دون نقطة الانكسار، والأنماط تتكفّل بذلك. */
export function MenuButton({ className, ...props }: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  const { open, setOpen } = useShell()
  return (
    <button
      type="button"
      className={cn("naf-icon-btn naf-menu-btn", className)}
      aria-label={TERMS.menu}
      aria-expanded={open}
      aria-controls="naf-sidebar"
      onClick={() => setOpen(!open)}
      {...props}
    >
      <Menu size={20} aria-hidden="true" />
    </button>
  )
}

/**
 * «طيّ اللوحة» / «إظهار اللوحة» — زرٌّ واحد بحالين يقول ما سيحدث
 * (naf-terms.md §٢). على الحاسب وحده؛ على الجوال زرّ القائمة مكانه.
 */
export function PanelToggle({ className, ...props }: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  const { collapsed, setCollapsed } = useShell()
  const label = collapsed ? TERMS.expandPanel : TERMS.collapsePanel
  return (
    <button
      type="button"
      className={cn("naf-icon-btn naf-panel-toggle", className)}
      aria-label={label}
      title={label}
      aria-expanded={!collapsed}
      aria-controls="naf-sidebar"
      onClick={() => setCollapsed(!collapsed)}
      {...props}
    >
      <PanelRight size={20} aria-hidden="true" />
    </button>
  )
}

/** الحجاب. يُركَّب مرّة واحدة داخل AppShell. */
export function ShellBackdrop() {
  const { open, setOpen } = useShell()
  return (
    <div
      className={cn("naf-backdrop", open && "is-open")}
      onClick={() => setOpen(false)}
      aria-hidden="true"
    />
  )
}

export interface Crumb {
  label: string
  href?: string
}

/** فتات المسار. الفاصل `ChevronLeft` من الخريطة، ويُقلب في LTR. */
export function Breadcrumbs({ items, className }: { items: Crumb[]; className?: string }) {
  if (items.length === 0) return null
  return (
    <nav className={cn("naf-crumbs", className)} aria-label={TERMS.breadcrumb}>
      {items.map((crumb, index) => {
        const isLast = index === items.length - 1
        return (
          <React.Fragment key={`${crumb.label}-${index}`}>
            <ChevronLeft size={16} className="naf-crumb-sep" aria-hidden="true" />
            {crumb.href && !isLast ? (
              <a href={crumb.href} className="naf-crumb">
                {crumb.label}
              </a>
            ) : (
              <span
                className={cn("naf-crumb", isLast && "is-current")}
                aria-current={isLast ? "page" : undefined}
              >
                {crumb.label}
              </span>
            )}
          </React.Fragment>
        )
      })}
    </nav>
  )
}

/* ── كل المنصات ── */

export interface PlatformsLinkProps
  extends Omit<React.AnchorHTMLAttributes<HTMLAnchorElement>, "href"> {
  /**
   * عنوان مركز الهوية كما تعرفه المنصة (`AUTH_ISSUER`) — لا يُكتب في
   * الواجهة رقماً ثابتاً. فارغٌ يعني منصةً تعمل بلا مركز (خادم محلي)،
   * فلا يُعرض الزرّ أصلاً بدل أن يشير إلى لا مكان.
   */
  href?: string | null
}

/**
 * @deprecated منذ 2.0 — أوّل `Rail` هو هذا الزرّ نفسه. يبقى لمنصةٍ لم
 * تركّب الشريط بعد، ويُخفى تلقائياً حين يُركَّب.
 *
 * زرّ ظاهر إلى شبكة المنصات في المركز، يوضع في `HeaderEnd` قبل قائمة
 * الحساب مباشرةً. خلفيته اللون الأساسي لأنه الطريق الوحيد من منصة إلى
 * أختها — وكان مدفوناً: الخروج وحده كان يعيد القارئ إلى الشبكة.
 *
 * يفتح في اللسان نفسه: المركز والمنصات نظامٌ واحد يتنقّل فيه القارئ،
 * لا أداةٌ خارجية تُفتح بجوار ما هو فيه.
 */
export const PlatformsLink = React.forwardRef<HTMLAnchorElement, PlatformsLinkProps>(
  ({ href, className, ...props }, ref) => {
    if (!href) return null
    return (
      <a
        ref={ref}
        href={href}
        className={cn("naf-platforms-link", className)}
        aria-label={TERMS.allPlatforms}
        title={TERMS.allPlatforms}
        {...props}
      >
        <House size={16} aria-hidden="true" />
        <span className="naf-platforms-link-label">{TERMS.allPlatforms}</span>
      </a>
    )
  }
)
PlatformsLink.displayName = "PlatformsLink"

/* ── قائمة الحساب ── */

export interface AccountMenuItem {
  label: string
  icon?: React.ReactNode
  href?: string
  onSelect?: () => void
}

export interface AccountMenuProps {
  /**
   * اسم صاحب الحساب كما هو مسجَّل في المركز — لا بريده ولا درجته.
   *
   * يُمرَّر كما هو ولو كان فارغاً: البديل هنا لا في المنصة، وإلا اختار
   * كلٌّ بديله. وقع فعلاً — منصتان وضعتا البريد مكان الاسم الغائب،
   * والبريد معرّف دخول لا يُخاطَب به أحد (naf-terms.md §١٠).
   */
  name?: string | null
  email?: string
  /** درجة الصلاحية كما هي مسجّلة في naf-terms.md — لا تُصاغ هنا. */
  role?: string
  /**
   * رابط الصورة الشخصية كما يعطيه المركز — مطالبة `picture` في رمز الدخول
   * (docs/naf-rail.md «الصورة الشخصية»). فارغاً يظهر أول حرف من الاسم.
   */
  avatarUrl?: string | null
  /** بنود تخصّ المنصة، بأيقوناتها المسجّلة. تُعرض فوق الخروج. */
  items?: AccountMenuItem[]
  /**
   * الوضع كما في حساب القارئ. مُبدِّل المظهر حاضرٌ في القائمة دائماً — موضعه
   * ثابت في كل منصة وفي المركز — والاختيار واحدٌ في الحساب يسري في الكل.
   */
  theme?: ThemeChoice
  /** يصله الوضع الجديد لتحفظه المنصة في الحساب. */
  onThemeChange?: (theme: ThemeChoice) => void
  /**
   * @deprecated منذ 2.0 المُبدِّل مبنيٌّ في القائمة — مرّر `theme` و
   * `onThemeChange`. يبقى لمنصةٍ لم تنتقل بعد، ويحلّ محلّ المبنيّ إن مُرِّر.
   */
  appearance?: React.ReactNode
  onLogout: () => void
  className?: string
}

/** أول حرف من الاسم، بديلاً عن صورة غائبة. */
function initial(name: string): string {
  return Array.from(name.trim())[0] ?? "؟"
}

export interface UserAvatarProps extends React.HTMLAttributes<HTMLSpanElement> {
  /** اسم صاحب الحساب — مصدر الحرف حين لا صورة أو تتعذّر. */
  name?: string | null
  /** رابط الصورة الشخصية من المركز. */
  src?: string | null
  /** `md` في الترويسة، و`lg` حيث يُعرض الحساب نفسه — الملف الشخصي والتحية. */
  size?: "md" | "lg"
}

/**
 * الصورة الشخصية، أو أول حرف من الاسم بديلاً عنها. زخرفيةٌ دائماً: الاسم
 * يُقرأ نصّاً بجوارها، فلا وصف للصورة.
 *
 * صورةٌ تتعذّر — حُذفت أو انقطع الاتصال — تسقط إلى الحرف لا إلى رمزٍ مكسور.
 */
export const UserAvatar = React.forwardRef<HTMLSpanElement, UserAvatarProps>(
  ({ name, src, size = "md", className, ...props }, ref) => {
    const [failed, setFailed] = React.useState(false)
    // مصدرٌ جديد يستحقّ محاولةً جديدة. يُتتبَّع أثناء التصيير لا في useEffect:
    // react-hooks 7 يرفض setState داخل effect (set-state-in-effect)، والتتبّع
    // هنا يعيد الضبط قبل الرسم فلا تظهر الحروف لحظةً فوق صورةٍ صالحة.
    const [lastSrc, setLastSrc] = React.useState(src)
    if (src !== lastSrc) {
      setLastSrc(src)
      setFailed(false)
    }
    const shown = name?.trim() || TERMS.noName
    return (
      <span
        ref={ref}
        aria-hidden="true"
        className={cn("naf-avatar", size === "lg" && "naf-avatar--lg", className)}
        {...props}
      >
        {src && !failed ? (
          <img src={src} alt="" className="naf-avatar-img" onError={() => setFailed(true)} />
        ) : (
          initial(shown)
        )}
      </span>
    )
  }
)
UserAvatar.displayName = "UserAvatar"

/**
 * قائمة الحساب: الهوية والمظهر وبنود المنصة ثم تسجيل الخروج.
 *
 * الخروج داخل القائمة لا زرّاً ظاهراً: زرٌّ منفرد بجوار الإشعارات يُنقر
 * سهواً، وهو إجراء لا رجعة فيه في الجلسة. والقائمة تجمع أوامر الحساب في
 * موضع واحد فلا يبحث القارئ عنها في خمس منصات في خمسة أماكن.
 */
export function AccountMenu({
  name,
  email,
  role,
  avatarUrl,
  items = [],
  theme,
  onThemeChange,
  appearance,
  onLogout,
  className,
}: AccountMenuProps) {
  const [open, setOpen] = React.useState(false)
  const wrapRef = React.useRef<HTMLDivElement>(null)
  const triggerRef = React.useRef<HTMLButtonElement>(null)

  // البديل يُحسم هنا مرّة واحدة للمنصات الخمس
  const shown = name?.trim() || TERMS.noName

  // النقر خارج القائمة يغلقها، وEsc يغلقها ويعيد التركيز إلى زرّها —
  // وإلا ضاع التركيز في أوّل الصفحة بعد الإغلاق بلوحة المفاتيح.
  React.useEffect(() => {
    if (!open) return
    const onPointerDown = (e: PointerEvent) => {
      if (!wrapRef.current?.contains(e.target as Node)) setOpen(false)
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return
      setOpen(false)
      triggerRef.current?.focus()
    }
    document.addEventListener("pointerdown", onPointerDown)
    document.addEventListener("keydown", onKey)
    return () => {
      document.removeEventListener("pointerdown", onPointerDown)
      document.removeEventListener("keydown", onKey)
    }
  }, [open])

  return (
    <div ref={wrapRef} className={cn("naf-account-wrap", className)}>
      <button
        ref={triggerRef}
        type="button"
        className="naf-account"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={TERMS.account}
        onClick={() => setOpen((v) => !v)}
      >
        <UserAvatar name={shown} src={avatarUrl} />
        {/* الاسم وحده في الترويسة — لا الدور ولا البريد.
            كانت الخمس تعرض ثلاثة أشياء مختلفة في هذا الموضع: اثنتان
            الاسمَ ودرجتَه، واثنتان البريد، وواحدة البريد ودرجته. فمن
            يفتح منصتين يرى نفسه شخصين. والدرجة والبريد لم يُحذفا —
            انتقلا إلى صدر القائمة، حيث يُطلبان عن قصد. */}
        <span className="naf-account-text">
          <span className="naf-account-name">{shown}</span>
        </span>
        <ChevronDown size={16} className="naf-account-chevron" aria-hidden="true" />
      </button>

      {/* تبقى في الشجرة مطويّةً: الخروج حركةٌ تكتمل قبل أن تُخفى، والأنماط
          تتكفّل بذلك من `data-state` (naf-app-shell.css «طبقاتٌ عابرة»). */}
      <div className="naf-account-menu" role="menu" data-state={open ? "open" : "closed"}>
        {/* صدر القائمة يحمل الهوية كاملة: الاسم ثم الدرجة ثم البريد.
            هنا موضعها لا في الترويسة — يُقرأ عند طلبه. */}
        <div className="naf-account-menu-header">
          <div className="naf-account-name">{shown}</div>
          {role ? <div className="naf-account-role">{role}</div> : null}
          {/* البريد يخلط لاتينياً بعربية الواجهة، فيُعزل اتجاهه */}
          {email ? (
            <bdi className="naf-account-menu-email">{email}</bdi>
          ) : null}
        </div>

        <hr className="naf-account-menu-sep" />
        <div className="naf-account-menu-appearance">
          <div className="naf-account-menu-email">{TERMS.appearance}</div>
          {appearance ?? <ThemeToggle value={theme} onValueChange={onThemeChange} />}
        </div>

        {items.length > 0 ? <hr className="naf-account-menu-sep" /> : null}
        {items.map((item) =>
          item.href ? (
            <a
              key={item.label}
              href={item.href}
              role="menuitem"
              className="naf-account-menu-item"
              onClick={() => setOpen(false)}
            >
              {item.icon}
              <span>{item.label}</span>
            </a>
          ) : (
            <button
              key={item.label}
              type="button"
              role="menuitem"
              className="naf-account-menu-item"
              onClick={() => {
                setOpen(false)
                item.onSelect?.()
              }}
            >
              {item.icon}
              <span>{item.label}</span>
            </button>
          )
        )}

        <hr className="naf-account-menu-sep" />
        <button
          type="button"
          role="menuitem"
          className="naf-account-menu-item"
          onClick={() => {
            setOpen(false)
            onLogout()
          }}
        >
          <LogOut size={20} aria-hidden="true" />
          <span>{TERMS.signOut}</span>
        </button>
      </div>
    </div>
  )
}

/* ── المحتوى ── */

export interface AppContentProps extends React.HTMLAttributes<HTMLElement> {
  /** شاشة تدير حشوها وتمريرها بنفسها — محادثة أو محرّر أو لوح. */
  flush?: boolean
}

export const AppContent = React.forwardRef<HTMLElement, AppContentProps>(
  ({ flush = false, className, id = CONTENT_ID, ...props }, ref) => (
    <main
      ref={ref}
      id={id}
      tabIndex={-1}
      className={cn("naf-content", flush && "naf-content--flush", className)}
      {...props}
    />
  )
)
AppContent.displayName = "AppContent"

export const AppMain = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  ({ className, ...props }, ref) => (
    <div ref={ref} className={cn("naf-main", className)} {...props} />
  )
)
AppMain.displayName = "AppMain"

export type PageWidth = "narrow" | "default" | "wide" | "full"

const PAGE_WIDTH_CLASS: Record<PageWidth, string> = {
  narrow: "naf-page--narrow",
  default: "",
  wide: "naf-page--wide",
  full: "naf-page--full",
}

export interface PageProps extends React.HTMLAttributes<HTMLDivElement> {
  /** درجة العرض من الرموز المسجّلة — لا رقم يُكتب في الشاشة. */
  width?: PageWidth
}

/** حاضن الصفحة. يوسّط المحتوى ويحدّ عرضه بدرجة مسجّلة. */
export const Page = React.forwardRef<HTMLDivElement, PageProps>(
  ({ width = "default", className, ...props }, ref) => (
    <div ref={ref} className={cn("naf-page", PAGE_WIDTH_CLASS[width], className)} {...props} />
  )
)
Page.displayName = "Page"
