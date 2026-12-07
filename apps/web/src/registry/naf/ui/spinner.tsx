import * as React from "react"
import { LoaderCircle } from "lucide-react"

import { cn } from "@/registry/naf/lib/utils"

// مؤشّر انتظار: LoaderCircle «عملٌ يجري الآن» من naf-icons.md، يدور.
//
// يتوقّف الدوران لمن طلب تقليل الحركة، وتبقى الأيقونة ظاهرة — المعنى
// يحمله الشكل والنصّ لا الحركة.
//
// داخل زرٍّ بجوار نصّه («نشر») لا يحتاج تسمية: الزرّ معطّل ونصّه يكفي،
// فيُمرَّر label فارغاً ويُخفى عن قارئ الشاشة. وحده في مكانٍ يلزمه label
// من naf-terms.md («جارٍ التحميل» مثلاً).

export interface SpinnerProps extends React.SVGAttributes<SVGSVGElement> {
  label?: string
}

const Spinner = React.forwardRef<SVGSVGElement, SpinnerProps>(
  ({ className, label, ...props }, ref) => (
    <LoaderCircle
      ref={ref}
      role={label ? "status" : undefined}
      aria-label={label || undefined}
      aria-hidden={label ? undefined : true}
      className={cn("size-5 shrink-0 animate-spin motion-reduce:animate-none", className)}
      {...props}
    />
  )
)
Spinner.displayName = "Spinner"

export { Spinner }
