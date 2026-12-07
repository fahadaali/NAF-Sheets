"use client"

import * as React from "react"
import { Search } from "lucide-react"

import { cn } from "@/registry/naf/lib/utils"
import { Input } from "@/registry/naf/ui/input"

// حاوية شبكة بطاقات المنصات.
//
// وجودها في السجلّ لا في المنصة مقصود رغم بساطتها: عدد الأعمدة عند كل عرض
// والفجوة بينها قرارٌ واحد يجب أن يتطابق أينما عُرضت الشبكة. تركُه لكل شاشة
// هو بالضبط كيف تفترق منصتان في تخطيط واحد.
//
// عمود واحد على الجوّال — البطاقة بشعارها ووصفها بسطرين لا تُقرأ في نصف
// عرض 375 بكسل.
//
// لا هوامش خارجية: المسافة حول الشبكة مسؤولية العنصر الأب.

export const PlatformGrid = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  ({ className, ...props }, ref) => (
    <div
      ref={ref}
      className={cn("grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3", className)}
      {...props}
    />
  )
)
PlatformGrid.displayName = "PlatformGrid"

/* ── البحث في المنصات ──
   تسعٌ تُقرأ بنظرة في ثلاثة صفوف؛ وما زاد يُبحث فيه (naf-terms.md §٢).
   فالحقل لا يظهر قبل العاشرة: حقلُ بحثٍ فوق ست بطاقات ضجيجٌ لا عون. */

export const PLATFORM_SEARCH_THRESHOLD = 9

const TERMS = {
  search: "البحث في المنصات",
  empty: "لا نتائج مطابقة لبحثك. جرّب كلمات أخرى.",
}

/** يوحّد ما يختلف رسمُه ومعناه واحد: الهمزات والتاء المربوطة والألف المقصورة والتشكيل. */
function normalize(value: string): string {
  return value
    .normalize("NFKD")
    .replace(/[\u064B-\u065F\u0670]/g, "")
    .replace(/[أإآ]/g, "ا")
    .replace(/ة/g, "ه")
    .replace(/ى/g, "ي")
    .toLowerCase()
    .trim()
}

export interface SearchablePlatform {
  nameAr: string
  description?: string | null
}

/** المنصات التي يطابق اسمُها أو وصفُها البحث، بترتيبها الأصلي. */
export function filterPlatforms<T extends SearchablePlatform>(platforms: T[], query: string): T[] {
  const q = normalize(query)
  if (!q) return platforms
  return platforms.filter(
    (p) => normalize(p.nameAr).includes(q) || normalize(p.description ?? "").includes(q)
  )
}

export interface PlatformSearchProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, "onChange" | "value" | "size"> {
  value: string
  onValueChange: (value: string) => void
  /** عدد المنصات الظاهرة للقارئ — الحقل لا يُعرض إلا إذا زاد على التسع. */
  count: number
  /**
   * عدد ما طابق البحث. صفرٌ يُعلَن لقارئ الشاشة من منطقةٍ حيّة مركّبة مع
   * الحقل — منطقةٌ تُركَّب مع نصّها لا يُعلنها كل قارئ.
   */
  results?: number
}

/** حقل «البحث في المنصات» فوق الشبكة. لا يُركَّب إلا حين يلزم. */
export function PlatformSearch({
  value,
  onValueChange,
  count,
  results,
  className,
  ...props
}: PlatformSearchProps) {
  if (count <= PLATFORM_SEARCH_THRESHOLD) return null
  return (
    <div className={cn("relative", className)}>
      <Search
        size={20}
        aria-hidden="true"
        className="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 text-muted-foreground"
      />
      <Input
        type="search"
        value={value}
        onChange={(e) => onValueChange(e.target.value)}
        placeholder={TERMS.search}
        aria-label={TERMS.search}
        className="ps-10"
        {...props}
      />
      <p role="status" className="sr-only">
        {value.trim() && results === 0 ? TERMS.empty : ""}
      </p>
    </div>
  )
}

/**
 * النتيجة الفارغة المسجّلة. تُعرض مكان الشبكة لا فوقها. ولا تُعلَن هي:
 * الإعلان من `PlatformSearch results` كي لا يُسمع مرّتين.
 */
export function PlatformSearchEmpty({ className }: { className?: string }) {
  return (
    <p className={cn("py-12 text-center text-muted-foreground", className)}>
      {TERMS.empty}
    </p>
  )
}
