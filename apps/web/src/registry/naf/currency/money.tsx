"use client"

import * as React from "react"

import { cn } from "@/registry/naf/lib/utils"
import { formatAmount } from "@/registry/naf/lib/format"

/**
 * مبلغ بالريال السعودي.
 *
 * - المبلغ كاملاً داخل bdi فلا ينقلب ترتيبه داخل نص عربي
 * - أرقام متساوية العرض فتتحاذى الأعمدة في الجداول
 * - الرمز U+20C1 بارتفاع النص، وفراغه يتبع اتجاه النص
 * - إن تعذّر تحميل الخط ظهر البديل النصي "ر.س"
 *
 * التنسيق من formatAmount حصراً. لا تنسّق مبلغاً في مكوّن.
 */

const RIYAL = "⃁"
const FALLBACK = "ر.س"
const PROBE = `1em "Saudi Riyal"`

export interface MoneyProps extends React.HTMLAttributes<HTMLElement> {
  /** المبلغ رقماً. التنسيق مسؤولية المكوّن لا المستدعي. */
  value: number
}

/** هل حُمّل خط الرمز؟ نبدأ بافتراض نعم: الخط مستضاف ذاتياً ويصل مع
 * الصفحة، فالحالة الشائعة ألا يومض شيء. البديل يظهر عند الفشل فقط. */
function useRiyalFont(): boolean {
  const [hasFont, setHasFont] = React.useState(true)

  React.useEffect(() => {
    if (typeof document === "undefined" || !document.fonts) return
    let alive = true

    // نمرّر الرمز نفسه: الخط مقيّد بـ unicode-range على U+20C1،
    // والنص الافتراضي لـ check لا يقع داخل النطاق فيعطي نتيجة خاطئة.
    document.fonts
      .load(PROBE, RIYAL)
      .then(() => {
        if (alive) setHasFont(document.fonts.check(PROBE, RIYAL))
      })
      .catch(() => {
        if (alive) setHasFont(false)
      })

    return () => {
      alive = false
    }
  }, [])

  return hasFont
}

const Money = React.forwardRef<HTMLElement, MoneyProps>(
  ({ value, className, ...props }, ref) => {
    const hasFont = useRiyalFont()

    return (
      <bdi ref={ref} className={cn("naf-money tabular-nums", className)} {...props}>
        {formatAmount(value)}
        {hasFont ? (
          <span className="naf-riyal" aria-hidden="true">
            {RIYAL}
          </span>
        ) : (
          <span className="naf-riyal-fallback" aria-hidden="true">
            {FALLBACK}
          </span>
        )}
        <span className="sr-only">ريال سعودي</span>
      </bdi>
    )
  }
)
Money.displayName = "Money"

/**
 * الرمز وحده، لحقلِ إدخال مبلغ: يوضع داخل الحقل على طرفه، واسم الحقل
 * «المبلغ» بلا «بالريال». الارتفاع والبديل «ر.س» كما في Money، فالرمز
 * في الحقل هو نفسه في العرض. لا يُكتب الرمز في نصٍّ بيده.
 *
 * @example
 *   <div className="relative">
 *     <Input inputMode="decimal" className="pe-10" aria-describedby="amount-unit" />
 *     <RiyalSymbol id="amount-unit" className="pointer-events-none absolute inset-y-0 end-3 flex items-center text-muted-foreground" />
 *   </div>
 */
const RiyalSymbol = React.forwardRef<HTMLSpanElement, React.HTMLAttributes<HTMLSpanElement>>(
  ({ className, ...props }, ref) => {
    const hasFont = useRiyalFont()

    return (
      <span ref={ref} className={cn("naf-money", className)} {...props}>
        <span className={hasFont ? "naf-riyal" : "naf-riyal-fallback"} aria-hidden="true">
          {hasFont ? RIYAL : FALLBACK}
        </span>
        <span className="sr-only">ريال سعودي</span>
      </span>
    )
  }
)
RiyalSymbol.displayName = "RiyalSymbol"

export { Money, RiyalSymbol }
