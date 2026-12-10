import * as React from "react"

import { cn } from "@/registry/naf/lib/utils"
import { Checkbox } from "@/registry/naf/ui/checkbox"

// شبكة اختيار متعدد: اختيار عدّة عناصر من قائمة قصيرة معروفة — منصات النشر
// مثلاً. كلُّ خانة <label> فيها مربّع الاختيار ثم الأيقونة ثم الاسم، فمنطقة
// النقر الخانة كلّها، ولوحة المفاتيح وقارئ الشاشة من مربّع المتصفح نفسه.
//
// لماذا لا أزرار: زرٌّ يتّسع لاسمه يلتفّ صفوفاً غير متساوية، والضغط المرسوم
// بتغيير variant ينقلب في الوضع الداكن فلا يُعرف المختار. هنا الأعمدة متساوية،
// والمختارة تُرى بأربعة معاً: المربّع المؤشَّر، والحدّ --primary، والسطح
// --primary-soft، والنص --primary-strong — كشريحة التصفية.
//
// العمود لا يضيق عن calc(var(--spacing) * 44): يتّسع لأطول اسم منصة مع
// أيقونته، فيصير عموداً واحداً في لوحة جانبية واثنين في نافذة نموذج. والخانة
// بارتفاع md (h-10)، وانحناؤها rounded-sm: عنصر تحكّم. وحلقة التركيز حلقة
// المربّع نفسه، لا حلقة ثانية على الخانة.
//
// وما يلي الاسم — شارة حالةٍ مثلاً — في trailing: يُرسم في آخر الخانة ولا
// ينكمش، فيُقتطع الاسم الطويل وتبقى الشارة كاملة.
//
// الشبكة <fieldset> بـ legend: الخيارات وحدها لا تقول عمّ يُسأل. والعنوان
// من naf-terms.md.

export interface CheckboxGridOption {
  value: string
  label: React.ReactNode
  icon?: React.ReactNode
  /** ما يلي الاسم في آخر الخانة، كشارة حالة. لا ينكمش، والاسم هو ما يُقتطع. */
  trailing?: React.ReactNode
  disabled?: boolean
}

export interface CheckboxGridProps
  extends Omit<React.FieldsetHTMLAttributes<HTMLFieldSetElement>, "onChange"> {
  legend: React.ReactNode
  /** يُخفى العنوان بصرياً ويبقى لقارئ الشاشة — حين يسبق الشبكةَ عنوانٌ ظاهر. */
  hideLegend?: boolean
  options: CheckboxGridOption[]
  value: string[]
  onValueChange: (value: string[]) => void
  name?: string
}

const columns: React.CSSProperties = {
  gridTemplateColumns: "repeat(auto-fill, minmax(calc(var(--spacing) * 44), 1fr))",
}

const CheckboxGrid = React.forwardRef<HTMLFieldSetElement, CheckboxGridProps>(
  (
    { className, style, legend, hideLegend = false, options, value, onValueChange, name, disabled, ...props },
    ref
  ) => {
    const toggle = (option: string, checked: boolean) => {
      onValueChange(
        checked
          ? options.map((o) => o.value).filter((v) => v === option || value.includes(v))
          : value.filter((v) => v !== option)
      )
    }

    return (
      <fieldset ref={ref} disabled={disabled} className={cn("min-w-0", className)} style={style} {...props}>
        <legend className={cn("mb-2 text-sm font-medium text-foreground", hideLegend && "sr-only")}>
          {legend}
        </legend>
        <div className="grid gap-2" style={columns}>
          {options.map((option) => {
            const checked = value.includes(option.value)
            return (
              <label
                key={option.value}
                className={cn(
                  "flex h-10 min-w-0 cursor-pointer items-center gap-2 rounded-sm border px-3",
                  "text-sm font-medium transition-colors",
                  "[&_svg]:size-4 [&_svg]:shrink-0",
                  checked
                    ? "border-primary bg-primary-soft text-primary-strong"
                    : "border-border bg-card text-foreground hover:bg-accent hover:text-accent-foreground",
                  "has-[:disabled]:cursor-not-allowed has-[:disabled]:opacity-50"
                )}
              >
                <Checkbox
                  name={name}
                  value={option.value}
                  checked={checked}
                  disabled={option.disabled}
                  onChange={(event) => toggle(option.value, event.target.checked)}
                />
                {option.icon}
                <span className="truncate">{option.label}</span>
                {option.trailing ? <span className="ms-auto shrink-0">{option.trailing}</span> : null}
              </label>
            )
          })}
        </div>
      </fieldset>
    )
  }
)
CheckboxGrid.displayName = "CheckboxGrid"

export { CheckboxGrid }
