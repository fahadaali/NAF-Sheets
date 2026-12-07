import * as React from "react"

import { cn } from "@/registry/naf/lib/utils"

// شريط نسبة: قيمة من حدٍّ أعلى. يبدأ الامتلاء من بداية السطر في الاتجاهين،
// لأن العرض نسبةٌ على عنصرٍ كتليّ لا إزاحةٌ فيزيائية.
//
// الشريط لا يحمل الرقم: اعرض القيمة نصّاً بجواره عبر naf-format، معزولة
// بـ<bdi>. و aria-label إلزامي لأن الشريط وحده لا يقول ماذا يقيس.

export interface ProgressProps extends React.HTMLAttributes<HTMLDivElement> {
  value: number
  max?: number
  "aria-label": string
}

const Progress = React.forwardRef<HTMLDivElement, ProgressProps>(
  ({ className, value, max = 100, ...props }, ref) => {
    const safeMax = max > 0 ? max : 1
    const clamped = Math.min(Math.max(value, 0), safeMax)
    const percent = (clamped / safeMax) * 100
    return (
      <div
        ref={ref}
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={safeMax}
        aria-valuenow={clamped}
        className={cn("h-2 w-full overflow-hidden rounded-full bg-muted", className)}
        {...props}
      >
        <div className="h-full rounded-full bg-primary transition-[width]" style={{ width: `${percent}%` }} />
      </div>
    )
  }
)
Progress.displayName = "Progress"

export { Progress }
