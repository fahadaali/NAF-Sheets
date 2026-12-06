"use client"

import * as React from "react"
import type { LucideIcon } from "lucide-react"

import { cn } from "@/registry/naf/lib/utils"

// اختيار مقطّع: خياراتٌ متكافئة متلاصقة يُختار منها واحدٌ لا غير، وكلها ظاهرة.
//
// هو مجموعة راديو في سلوكه — role="radiogroup" و"radio" — لا مجموعة أزرار
// تشغيل وإطفاء. والفرق يسمعه قارئ الشاشة: FilterChip تقول «مضغوط» عن كل شريحةٍ
// وحدها ويجتمع منها أكثر من واحدة، وهذا يقول «مختار، ‹ن› من ‹م›» عن واحدٍ بين
// إخوته. فما يُختار منه واحدٌ يأخذ هذا، وما يُجمع منه أكثر يأخذ FilterChip.
//
// ولا يصلح Select بديلاً حين تكون الخيارات قليلة ومتكافئة: إخفاؤها خلف نقرة
// يجعل غير المختار منها منسيّاً. فوق خمسة خيارات أو بعناوين طويلة، Select.
//
// لوحة المفاتيح كما يتوقّعها قارئ مجموعة الراديو: محطّةٌ واحدة في التاب هي
// المختار، والأسهم تنقل بين الخيارات وتختار معها، وHome وEnd إلى الطرفين.
// والأسهم تتبع اتجاه الكتابة: في العربية السهم الأيسر إلى التالي.
//
// الارتفاع من الثلاثة: md (h-10) الافتراضي، وsm (h-8) — والخيار في داخله
// أقصر بحشوة الإطار. والانحناء يكبر مع السطح: الإطار rounded-md والخيار
// rounded-sm، فلا ينحني الداخل أعرض من حاويته (§٤).

export interface SegmentedOption<T extends string = string> {
  value: T
  label: string
  /** أيقونة من naf-icons.md بمعناها المسجَّل. */
  icon?: LucideIcon
  /** أيقونة بلا نصّ: label يبقى اسمَ الخيار لقارئ الشاشة وفي title. */
  iconOnly?: boolean
  disabled?: boolean
  /** عددٌ منسَّقٌ من naf-format بعد الاسم — كمرشّحٍ يعدّ ما تحت كل خيار. يُعزل اتجاهه هنا. */
  count?: React.ReactNode
}

export interface SegmentedControlProps<T extends string = string>
  extends Omit<React.HTMLAttributes<HTMLDivElement>, "onChange" | "defaultValue"> {
  options: SegmentedOption<T>[]
  value: T
  onValueChange: (value: T) => void
  /** اسم المجموعة. إلزامي: الخيارات وحدها لا تقول عمّ يُسأل. */
  "aria-label": string
  size?: "sm" | "md"
  /** مقاس الأيقونة من سلّم الأيقونات: 16 في sm و20 في md. */
  iconSize?: 16 | 20
}

function SegmentedControlInner<T extends string>(
  {
    options,
    value,
    onValueChange,
    size = "md",
    iconSize,
    className,
    ...props
  }: SegmentedControlProps<T>,
  ref: React.ForwardedRef<HTMLDivElement>
) {
  const itemRefs = React.useRef<(HTMLButtonElement | null)[]>([])
  const enabled = options.map((o, i) => (o.disabled ? -1 : i)).filter((i) => i >= 0)
  const checkedIndex = options.findIndex((o) => o.value === value)
  // المحطّة الواحدة في التاب: المختار، وإن لم يكن فأوّل خيارٍ متاح.
  const tabStop = checkedIndex >= 0 && !options[checkedIndex]?.disabled ? checkedIndex : enabled[0]
  const icon = iconSize ?? (size === "sm" ? 16 : 20)

  const move = (from: number, step: 1 | -1 | "first" | "last") => {
    if (enabled.length === 0) return
    let next: number | undefined
    if (step === "first") next = enabled[0]
    else if (step === "last") next = enabled[enabled.length - 1]
    else {
      const pos = enabled.indexOf(from)
      next = enabled[(pos + step + enabled.length) % enabled.length]
    }
    const option = next === undefined ? undefined : options[next]
    if (next === undefined || !option) return
    itemRefs.current[next]?.focus()
    onValueChange(option.value)
  }

  const onKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>, index: number) => {
    const rtl = getComputedStyle(event.currentTarget).direction === "rtl"
    const forward = rtl ? "ArrowLeft" : "ArrowRight"
    const backward = rtl ? "ArrowRight" : "ArrowLeft"
    let step: 1 | -1 | "first" | "last" | null = null
    if (event.key === forward || event.key === "ArrowDown") step = 1
    else if (event.key === backward || event.key === "ArrowUp") step = -1
    else if (event.key === "Home") step = "first"
    else if (event.key === "End") step = "last"
    if (step === null) return
    event.preventDefault()
    move(index, step)
  }

  return (
    <div
      ref={ref}
      role="radiogroup"
      className={cn(
        // يتمرّر أفقياً داخل حاويته حين يضيق المكان (375): لا يفيض الصفحة، ولا
        // تُلفّ الخيارات سطرين. وحشوة p-1 تتّسع لحلقة التركيز فلا يقصّها التمرير.
        "inline-flex max-w-full items-center gap-1 overflow-x-auto rounded-md border border-border bg-card p-1",
        size === "sm" ? "h-8" : "h-10",
        className
      )}
      {...props}
    >
      {options.map((option, index) => {
        const active = option.value === value
        const Icon = option.icon
        return (
          <button
            key={option.value}
            ref={(el) => {
              itemRefs.current[index] = el
            }}
            type="button"
            role="radio"
            aria-checked={active}
            aria-label={option.iconOnly ? option.label : undefined}
            title={option.iconOnly ? option.label : undefined}
            tabIndex={index === tabStop ? 0 : -1}
            disabled={option.disabled}
            onClick={() => onValueChange(option.value)}
            onKeyDown={(event) => onKeyDown(event, index)}
            className={cn(
              "inline-flex h-full shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-sm font-medium transition-colors",
              size === "sm" ? "text-xs" : "text-sm",
              option.iconOnly ? "aspect-square" : "px-3",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
              "focus-visible:ring-offset-2 focus-visible:ring-offset-background",
              "disabled:pointer-events-none disabled:opacity-50",
              active
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:bg-accent hover:text-accent-foreground"
            )}
          >
            {Icon ? <Icon size={icon} aria-hidden /> : null}
            {option.iconOnly ? null : option.label}
            {option.count != null && !option.iconOnly ? (
              <span className="tabular-nums">
                <bdi>{option.count}</bdi>
              </span>
            ) : null}
          </button>
        )
      })}
    </div>
  )
}

export const SegmentedControl = React.forwardRef(SegmentedControlInner) as <T extends string>(
  props: SegmentedControlProps<T> & { ref?: React.ForwardedRef<HTMLDivElement> }
) => ReturnType<typeof SegmentedControlInner>
