import * as React from "react"

import { cn } from "@/registry/naf/lib/utils"

// شريحة تصفية: زرّ تبديل فوق قائمة، بتسمية وعددٍ اختياري.
//
// المختارة تُعلَن بـ aria-pressed وتُرى بالخلفية والحدّ واللون معاً، لا
// بواحدٍ منها. والعدد أرقام جدولية معزولة الاتجاه — يأتي مُنسَّقاً من
// naf-format.
//
// ارتفاعها sm (h-8)، أحد الارتفاعات الثلاثة. وانحناؤها rounded-sm: عنصر
// تحكّم. ليست شارة: الشارة تُبلّغ ولا تُنقَر، وهذه تُنقَر.

export interface FilterChipProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  pressed: boolean
  count?: string
}

const FilterChip = React.forwardRef<HTMLButtonElement, FilterChipProps>(
  ({ className, pressed, count, children, type = "button", ...props }, ref) => (
    <button
      ref={ref}
      type={type}
      aria-pressed={pressed}
      className={cn(
        "inline-flex h-8 items-center gap-2 whitespace-nowrap rounded-sm border px-3",
        "text-sm font-medium transition-colors",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
        "focus-visible:ring-offset-2 focus-visible:ring-offset-background",
        "disabled:pointer-events-none disabled:opacity-50",
        "[&_svg]:size-4 [&_svg]:shrink-0",
        pressed
          ? "border-primary bg-primary-soft text-primary-strong"
          : "border-border bg-card text-foreground hover:bg-accent hover:text-accent-foreground",
        className
      )}
      {...props}
    >
      {children}
      {count !== undefined && (
        <span className="font-semibold tabular-nums">
          <bdi>{count}</bdi>
        </span>
      )}
    </button>
  )
)
FilterChip.displayName = "FilterChip"

export { FilterChip }
