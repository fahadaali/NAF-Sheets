import * as React from "react"

import { cn } from "@/registry/naf/lib/utils"

// مربّع الاختيار عنصر المتصفح الأصلي: يأتي بلوحة المفاتيح وقارئ الشاشة
// وحالة indeterminate بلا مكتبة. اللون من ‎--primary‎ عبر accent-color.
//
// size-4 مقاس الأيقونة الصغير في السلّم. ومنطقة النقر تتّسع بوضعه داخل
// <label> مع نصّه — لا بتكبير المربّع.
//
// بلا نصٍّ ظاهر بجواره (رأس عمود «تحديد الكل» مثلاً) يلزم aria-label.

export interface CheckboxProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, "type"> {
  /** حالة «بعضها محدَّد» — تُضبط على العنصر لأن HTML لا يقبلها سمةً. */
  indeterminate?: boolean
}

const Checkbox = React.forwardRef<HTMLInputElement, CheckboxProps>(
  ({ className, indeterminate = false, ...props }, forwardedRef) => {
    const innerRef = React.useRef<HTMLInputElement>(null)
    React.useImperativeHandle(forwardedRef, () => innerRef.current as HTMLInputElement)
    React.useEffect(() => {
      if (innerRef.current) innerRef.current.indeterminate = indeterminate
    }, [indeterminate])

    return (
      <input
        ref={innerRef}
        type="checkbox"
        className={cn(
          "peer size-4 shrink-0 cursor-pointer rounded-sm accent-primary",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
          "focus-visible:ring-offset-2 focus-visible:ring-offset-background",
          "disabled:cursor-not-allowed disabled:opacity-50",
          className
        )}
        {...props}
      />
    )
  }
)
Checkbox.displayName = "Checkbox"

export { Checkbox }
