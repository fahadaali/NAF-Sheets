import * as React from "react"
import { Equal, TrendingDown, TrendingUp } from "lucide-react"

import { cn } from "@/registry/naf/lib/utils"

// بطاقة المؤشّر — رقمٌ واحد بعنوانه، وتغيّرُه إن وُجد.
//
// العنوان من naf-terms.md «عناوين بطاقات العدّ»، والرقم يصل مُنسَّقاً من
// naf-format (والمبلغ من Money) — البطاقة لا تنسّق شيئاً، وتعزل الاتجاه
// وتجعل الأرقام جدولية فقط (§٨).
//
// التمييز (‎--emphasis‎، النعناعي) لعنصر واحد في الشاشة (§٦). فهو اختيارٌ
// صريح على بطاقة واحدة لا افتراضٌ: بطاقات مؤشّرات أربع كلها مميّزة تعني أن
// لا شيء مميّز. وشارة التغيّر تحمل أيقونتها ونصّها دائماً، فلا يُقرأ المعنى
// باللون وحده.
//
// والاتجاه من naf-icons.md «الاتجاه عن الفترة السابقة»: `TrendingUp` و
// `TrendingDown` و`Equal`. واللون لا يتبع السهم بل حكمَ المستهدف عليه
// (naf-terms.md §١٣ «اتجاه المستهدف»): انخفاض تكلفة الاكتساب مكسب. فالتراجع
// — حركةٌ تُبعد المؤشّر عن مستهدفه — بلون الخطأ، والتحسّن محايد أو بلون
// التمييز، والثبات محايد. والمقدار يُمرَّر بلا إشارة سالبة: الأيقونة تقول
// الاتجاه، ورقمٌ سالب بجانب سهمٍ هابط يقوله مرّتين.

export interface StatCardProps extends React.HTMLAttributes<HTMLDivElement> {
  /** عنوان البطاقة من naf-terms.md. */
  label: React.ReactNode
  /** الرقم مُنسَّقاً من naf-format. */
  value: React.ReactNode
  /** مقدار التغيّر مُنسَّقاً بلا إشارة — `formatPercent` أو `formatNumber`. */
  change?: React.ReactNode
  /** اتجاه التغيّر. الافتراضي الارتفاع. */
  direction?: "up" | "down" | "flat"
  /**
   * اتجاه المستهدف المسجّل للمؤشّر — naf-terms.md §١٣. يحدّد هل الحركة
   * تحسّنٌ أم تراجع. الافتراضي «الأعلى أفضل». و«ضمن نطاق» لا تحكم عليه
   * الحركة وحدها — ارتفاعٌ قد يُدخله النطاق أو يُخرجه — فشارته محايدة.
   */
  target?: "higher_better" | "lower_better" | "range"
  /** سطرٌ تحت الرقم: الفترة أو المرجع. */
  hint?: React.ReactNode
  /** البطاقة الأولى بين أخواتها: سطح البطاقة وظلّه بدل السطح الغائر. */
  featured?: boolean
  /** شارة التحسّن بلون التمييز. واحدة في الشاشة، وللتحسّن وحده. */
  emphasis?: boolean
}

// naf-terms.md §١٣ «الاتجاه عن الفترة السابقة».
const DIRECTION_TERMS = { up: "ارتفاع", down: "انخفاض", flat: "ثبات" } as const

export const StatCard = React.forwardRef<HTMLDivElement, StatCardProps>(
  (
    {
      label,
      value,
      change,
      direction = "up",
      target = "higher_better",
      hint,
      featured = false,
      emphasis = false,
      className,
      ...props
    },
    ref
  ) => {
    const Icon = direction === "down" ? TrendingDown : direction === "flat" ? Equal : TrendingUp
    const worse =
      (direction === "down" && target === "higher_better") ||
      (direction === "up" && target === "lower_better")
    const better = direction !== "flat" && target !== "range" && !worse
    return (
      <div
        ref={ref}
        className={cn(
          "flex flex-col gap-2 rounded-lg border border-border p-5 text-start",
          featured ? "bg-card text-card-foreground shadow-sm" : "bg-surface-inset text-foreground",
          className
        )}
        {...props}
      >
        <p className="text-sm font-medium text-muted-foreground">{label}</p>
        <div className="flex flex-wrap items-end gap-3">
          <bdi className="text-4xl font-semibold tabular-nums text-foreground">{value}</bdi>
          {change ? (
            <span
              className={cn(
                "mb-1 inline-flex items-center gap-1 rounded-sm px-2 py-0.5 text-xs font-semibold",
                worse
                  ? "bg-destructive-soft text-destructive-strong"
                  : better && emphasis
                    ? "bg-emphasis-soft text-emphasis-strong"
                    : "bg-muted text-muted-foreground"
              )}
            >
              <Icon aria-hidden="true" className="size-4" />
              {/* الأيقونة زخرفيّة لقارئ الشاشة والمقدار بلا إشارة — فالاتجاه
                  يُقرأ نصّاً من naf-terms.md §١٣، وإلا سمع «3%» بلا صعود ولا هبوط. */}
              <span className="sr-only">{DIRECTION_TERMS[direction]}</span>
              <bdi className="tabular-nums">{change}</bdi>
            </span>
          ) : null}
        </div>
        {hint ? <p className="text-sm text-muted-foreground">{hint}</p> : null}
      </div>
    )
  }
)
StatCard.displayName = "StatCard"
