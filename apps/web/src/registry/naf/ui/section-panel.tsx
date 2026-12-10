"use client"

import * as React from "react"
import { Search, type LucideIcon } from "lucide-react"

import { Button } from "@/registry/naf/ui/button"
import { Input } from "@/registry/naf/ui/input"
import {
  NavCount,
  Sidebar,
  SidebarFooter,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarNav,
  navLinkClassName,
  useShell,
} from "@/registry/naf/ui/app-shell"

// لوحة الأقسام مركّبةً: المنصة تمرّر بياناتها، والمكوّن يرتّبها.
//
// كان السجلّ يعطي القطع — SidebarHeader وSidebarNav وnavLinkClassName —
// ويترك ترتيبها للمنصة. فرحّلت منصةٌ غلافَ اللوحة وأبقت ما بداخله على
// حاله: شعارٌ مكرّر، وأقسامٌ أزرارٌ مصمتة، والإدارة بين الأدوات. وكل قيمةٍ
// فيها من الرموز، فاجتازت الفحوص وبقي شكلها قديماً. والترتيب هنا ثابت كما
// سُجّل في naf-terms.md «محتوى لوحة الأقسام وترتيبه»:
//
//   الرأس ← الإجراء الرئيسي ← البحث ← التنقّل ← قائمة السجلّات ← الذيل
//
// ولا مدخلَ لشعار: الشعار في الشريط. ولا مدخلَ لزرٍّ في التنقّل: كل قسمٍ
// رابطٌ بـnavLinkClassName. وعناوين المجموعات من المفاتيح الأربعة لا نصٌّ
// تكتبه المنصة، فلا تُزاد مجموعة ولا يُعاد تسميتها.

export type PanelGroupKey =
  | "content"
  | "measurement"
  | "communication"
  // مجموعات naf-hr الثلاث — مسجّلة لها وحدها (naf-terms.md «مجموعات التنقّل»).
  | "self"
  | "people"
  | "operations"
  | "system"

/** أسماء المجموعات وترتيبها — naf-terms.md «مجموعات التنقّل»: الأربع، وقبل «النظام» مجموعات naf-hr الثلاث. */
const GROUPS: { key: PanelGroupKey; label: string }[] = [
  { key: "content", label: "المحتوى" },
  { key: "measurement", label: "القياس" },
  { key: "communication", label: "التواصل" },
  { key: "self", label: "خدماتي" },
  { key: "people", label: "الموظفون" },
  { key: "operations", label: "العمليات" },
  { key: "system", label: "النظام" },
]

/** أقسامٌ بلا عنوان: أربعةٌ أو أقل، وإلا فالمجموعات. */
const MAX_UNGROUPED = 4

export interface PanelItem {
  key: string
  label: string
  /** أيقونة القسم من naf-icons.md بمعناها المسجَّل. */
  icon: LucideIcon
  /** وجهةٌ بمسار. */
  href?: string
  /** أو وجهةٌ بحالةٍ في المنصة لا بمسار. */
  onSelect?: () => void
  active?: boolean
  /** عددٌ منسَّقٌ من naf-format؛ يعزل NavCount اتجاهه. */
  count?: React.ReactNode
}

export interface PanelLinkProps {
  className: string
  "aria-current"?: "page"
  children: React.ReactNode
}

export interface SectionPanelProps {
  /** اسم المنصة كما في المركز. */
  title: string
  /** سطر الوصف تحت الاسم. */
  subtitle?: string
  /** زرٌّ واحد لأكثر ما يُنشأ في المنصة. */
  primaryAction?: { label: string; icon?: LucideIcon; onClick: () => void }
  /** حقلٌ يرشّح قائمة السجلّات. */
  search?: {
    value: string
    onValueChange: (value: string) => void
    placeholder: string
    /** إجراءٌ يتجاوز الترشيح — يظهر زرّاً تحت الحقل متى كُتب فيه. */
    onSubmit?: (value: string) => void
    submitLabel?: string
  }
  /** لوحة التحكم: أوّل التنقّل، خارج المجموعات. */
  home?: PanelItem
  /** أقسام العمل بلا عنوان — أربعةٌ أو أقل. */
  sections?: PanelItem[]
  /** المجموعات المسجّلة؛ الفارغة لا تظهر. */
  groups?: Partial<Record<PanelGroupKey, PanelItem[]>>
  /** قائمةٌ واحدة لسجلّات المستخدم تحت التنقّل، بعنوانٍ من naf-terms.md. */
  records?: { label: string; children: React.ReactNode }
  footer?: React.ReactNode
  /**
   * يبني الرابط بموجّه المنصة (NavLink في react-router، Link في Next).
   * الافتراضي <a href>. لا يُستدعى لعنصرٍ بلا href — ذاك زرّ onSelect.
   */
  renderLink?: (item: PanelItem, props: PanelLinkProps) => React.ReactNode
  className?: string
}

function ItemContent({ item }: { item: PanelItem }) {
  const Icon = item.icon
  return (
    <>
      <Icon size={20} aria-hidden="true" />
      <span className="naf-nav-label">{item.label}</span>
      {item.count != null ? <NavCount>{item.count}</NavCount> : null}
    </>
  )
}

function PanelNavItem({
  item,
  renderLink,
}: {
  item: PanelItem
  renderLink?: SectionPanelProps["renderLink"]
}) {
  const { setOpen } = useShell()
  const className = navLinkClassName(item.active)
  const current = item.active ? ("page" as const) : undefined
  const children = <ItemContent item={item} />

  if (item.href != null) {
    if (renderLink) {
      return <>{renderLink(item, { className, "aria-current": current, children })}</>
    }
    return (
      <a href={item.href} className={className} aria-current={current}>
        {children}
      </a>
    )
  }

  // وجهةٌ بحالة: زرٌّ في شكل الرابط. يغلق الورقة على الجوال كما يغلقها
  // الرابط في Sidebar — لا تبقى الورقة فوق القسم الذي اختاره القارئ.
  return (
    <button
      type="button"
      className={className}
      aria-current={current}
      onClick={() => {
        item.onSelect?.()
        setOpen(false)
      }}
    >
      {children}
    </button>
  )
}

export const SectionPanel = React.forwardRef<HTMLElement, SectionPanelProps>(
  (
    {
      title,
      subtitle,
      primaryAction,
      search,
      home,
      sections = [],
      groups = {},
      records,
      footer,
      renderLink,
      className,
    },
    ref
  ) => {
    // بلا process.env: المكوّن يُستهلك في Vite وNext معاً، وVite لا يعرّف process
    // في الواجهة. والتنبيه لا يظهر إلا لمنصةٍ خالفت القاعدة، فلا ضجيج منه.
    if (sections.length > MAX_UNGROUPED) {
      console.warn(
        `SectionPanel: ${sections.length} أقسام بلا عنوان. فوق ${MAX_UNGROUPED} تُوزَّع على المجموعات الأربع — naf-terms.md «مجموعات التنقّل».`
      )
    }

    const ActionIcon = primaryAction?.icon
    const query = search?.value.trim() ?? ""

    return (
      <Sidebar ref={ref} className={className}>
        <SidebarHeader>
          <div>
            <div className="naf-sidebar-brand-name">{title}</div>
            {subtitle ? <div className="naf-sidebar-brand-sub">{subtitle}</div> : null}
          </div>
        </SidebarHeader>

        {primaryAction || search ? (
          <div className="naf-panel-actions">
            {primaryAction ? (
              <Button className="w-full" onClick={primaryAction.onClick}>
                {ActionIcon ? <ActionIcon aria-hidden="true" /> : null}
                {primaryAction.label}
              </Button>
            ) : null}
            {search ? (
              <>
                <div className="naf-panel-search">
                  <Search size={16} aria-hidden="true" />
                  <Input
                    type="search"
                    className="ps-10"
                    aria-label={search.placeholder}
                    placeholder={search.placeholder}
                    value={search.value}
                    onChange={(e) => search.onValueChange(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && query && search.onSubmit) search.onSubmit(query)
                    }}
                  />
                </div>
                {query && search.onSubmit && search.submitLabel ? (
                  <Button
                    variant="ghost"
                    size="sm"
                    className="justify-start"
                    onClick={() => search.onSubmit?.(query)}
                  >
                    <Search aria-hidden="true" />
                    {search.submitLabel}
                  </Button>
                ) : null}
              </>
            ) : null}
          </div>
        ) : null}

        <div className="naf-panel-body">
          <SidebarNav>
            {home ? <PanelNavItem item={home} renderLink={renderLink} /> : null}
            {sections.map((item) => (
              <PanelNavItem key={item.key} item={item} renderLink={renderLink} />
            ))}
            {GROUPS.map(({ key, label }) => {
              const items = groups[key]
              // المجموعة الفارغة لا تظهر: العنوان يسقط مع آخر عنصرٍ تحته.
              if (!items || items.length === 0) return null
              return (
                <React.Fragment key={key}>
                  <SidebarGroupLabel>{label}</SidebarGroupLabel>
                  {items.map((item) => (
                    <PanelNavItem key={item.key} item={item} renderLink={renderLink} />
                  ))}
                </React.Fragment>
              )
            })}
          </SidebarNav>

          {records ? (
            <section className="naf-panel-records" aria-label={records.label}>
              <SidebarGroupLabel>{records.label}</SidebarGroupLabel>
              {records.children}
            </section>
          ) : null}
        </div>

        {footer ? <SidebarFooter>{footer}</SidebarFooter> : null}
      </Sidebar>
    )
  }
)
SectionPanel.displayName = "SectionPanel"

