import * as React from "react"

import { cn } from "@/registry/naf/lib/utils"

// زرّ الاختيار الواحد عنصرُ المتصفح الأصلي، كمربّع الاختيار: الأسهم تنقل بين
// أزرار المجموعة الواحدة (الاسم نفسه)، وقارئ الشاشة يقرأ «‹س› من ‹ص›» بلا
// مكتبة. اللون من ‎--primary‎ عبر accent-color، والمقاس size-4.
//
// RadioGroup حاويةٌ بدور radiogroup تحمل اسم السؤال: aria-labelledby إلى
// عنوانه الظاهر، أو aria-label إن لم يكن له عنوان. وكل Radio داخل <label>
// مع نصّه، فتتّسع منطقة النقر بالنصّ لا بتكبير الدائرة.

const RadioGroup = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  ({ className, ...props }, ref) => (
    <div ref={ref} role="radiogroup" className={cn("grid gap-2", className)} {...props} />
  )
)
RadioGroup.displayName = "RadioGroup"

const Radio = React.forwardRef<
  HTMLInputElement,
  Omit<React.InputHTMLAttributes<HTMLInputElement>, "type">
>(({ className, ...props }, ref) => (
  <input
    ref={ref}
    type="radio"
    className={cn(
      "peer size-4 shrink-0 cursor-pointer accent-primary",
      "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
      "focus-visible:ring-offset-2 focus-visible:ring-offset-background",
      "disabled:cursor-not-allowed disabled:opacity-50",
      className
    )}
    {...props}
  />
))
Radio.displayName = "Radio"

export { RadioGroup, Radio }
