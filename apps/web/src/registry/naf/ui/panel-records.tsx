"use client"

import * as React from "react"
import { EllipsisVertical, type LucideIcon } from "lucide-react"

import { cn } from "@/registry/naf/lib/utils"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/registry/naf/ui/dropdown-menu"
import { FilterChip } from "@/registry/naf/ui/filter-chip"
import { Spinner } from "@/registry/naf/ui/spinner"
import { useShell } from "@/registry/naf/ui/app-shell"

// قائمة السجلّات في لوحة الأقسام — تُمرَّر إلى SectionPanel في records.children.
//
// الصفّ سطرٌ واحد في كل منصة: أيقونة النوع، ثم العنوان يُقصّ، ثم علامة
// «جارٍ» إن كان، ثم الوقت في الطرف، ثم زرّ «المزيد». كانت المنصة الأولى ترسمه
// سطرين وزرَّي إعادة تسمية وحذف ظاهرين في كل صفّ — عشرون صفّاً فيها أربعون
// زرّاً تتنافس على العين، وزرّ حذفٍ ظاهرٌ تحت يد من يريد فتح المحادثة.
//
// الإجراءات في قائمة «المزيد» (EllipsisVertical) تظهر عند المرور والتركيز
// وفي الصفّ الحاليّ، وتبقى ظاهرة على اللمس حيث لا مرور. والحذف فيها بلون
// destructive-strong، والتأكيد على المنصة كما هو.
//
// عناوين الأيام من formatDayHeading، والشرائح فوق القائمة FilterChip.

export interface PanelRecordAction {
  key: string
  /** من naf-terms.md: «إعادة تسمية»، «حذف». */
  label: string
  icon?: LucideIcon
  destructive?: boolean
  onSelect: () => void
}

export interface PanelRecordProps {
  /** أيقونة نوع السجلّ من naf-icons.md. */
  icon: LucideIcon
  title: string
  /** وقتٌ أو تاريخٌ منسَّقٌ من naf-format؛ يُعزل اتجاهه هنا. */
  meta?: React.ReactNode
  active?: boolean
  href?: string
  onSelect?: () => void
  /** يجري عليه عملٌ الآن — النصّ من naf-terms.md («جارٍ التوليد»). */
  busyLabel?: string
  actions?: PanelRecordAction[]
}

export function PanelRecord({
  icon: Icon,
  title,
  meta,
  active,
  href,
  onSelect,
  busyLabel,
  actions = [],
}: PanelRecordProps) {
  const { setOpen } = useShell()
  const current = active ? ("page" as const) : undefined
  const body = (
    <>
      <Icon size={20} aria-hidden="true" />
      <span className="naf-nav-label">{title}</span>
      {busyLabel ? <Spinner label={busyLabel} className="size-4 text-muted-foreground" /> : null}
      {meta != null ? (
        <span className="naf-record-meta">
          <bdi>{meta}</bdi>
        </span>
      ) : null}
    </>
  )

  return (
    <div className={cn("naf-record", active && "is-active")}>
      {href != null ? (
        <a href={href} className="naf-nav-link naf-record-main" aria-current={current}>
          {body}
        </a>
      ) : (
        <button
          type="button"
          className="naf-nav-link naf-record-main"
          aria-current={current}
          onClick={() => {
            onSelect?.()
            setOpen(false)
          }}
        >
          {body}
        </button>
      )}
      {actions.length > 0 ? (
        <DropdownMenu>
          <DropdownMenuTrigger
            className="naf-record-more"
            aria-label={`المزيد: ${title}`}
            title="المزيد"
          >
            <EllipsisVertical size={16} aria-hidden="true" />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            {actions.map(({ key, label, icon: ActionIcon, destructive, onSelect: run }) => (
              <DropdownMenuItem
                key={key}
                variant={destructive ? "destructive" : "default"}
                // يجري الإجراء بعد أن تُغلق القائمة: نافذةٌ تُفتح في onSelect
                // نفسه تُفتح والقائمة ما زالت تحبس المؤشّر، فتبقى
                // pointer-events:none على body بعد إغلاق النافذة وتخمد الصفحة.
                onSelect={() => window.setTimeout(run, 0)}
              >
                {ActionIcon ? <ActionIcon aria-hidden="true" /> : null}
                {label}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
      ) : null}
    </div>
  )
}

export interface PanelRecordFilter {
  key: string
  label: string
  /** عددٌ منسَّقٌ من naf-format. */
  count?: string
}

export interface PanelRecordListProps {
  /** شرائح ترشيح فوق القائمة — مجلّدات، قضايا. */
  filters?: PanelRecordFilter[]
  activeFilter?: string
  onFilterChange?: (key: string) => void
  /** ما يُضاف بعد الشرائح: زرّ «قضية جديدة» مثلاً. */
  filterAction?: React.ReactNode
  /** السجلّات بأيامها؛ العنوان من formatDayHeading. */
  groups: { heading: string; items: React.ReactNode }[]
  /** حين لا سجلّ: نصٌّ من naf-terms.md يدعو إلى فعل. */
  empty?: React.ReactNode
}

export function PanelRecordList({
  filters,
  activeFilter,
  onFilterChange,
  filterAction,
  groups,
  empty,
}: PanelRecordListProps) {
  const hasItems = groups.some((g) => React.Children.count(g.items) > 0)
  return (
    <>
      {filters && filters.length > 0 ? (
        <div className="naf-record-filters">
          {filters.map((f) => (
            <FilterChip
              key={f.key}
              pressed={f.key === activeFilter}
              count={f.count}
              onClick={() => onFilterChange?.(f.key)}
            >
              {f.label}
            </FilterChip>
          ))}
          {filterAction}
        </div>
      ) : null}
      {hasItems
        ? groups.map((g) =>
            React.Children.count(g.items) > 0 ? (
              <div key={g.heading} className="naf-record-day">
                <div className="naf-record-day-heading">{g.heading}</div>
                {g.items}
              </div>
            ) : null
          )
        : empty
          ? <p className="naf-record-empty">{empty}</p>
          : null}
    </>
  )
}
