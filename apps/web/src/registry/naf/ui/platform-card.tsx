import * as React from "react"
import { CalendarX, CircleSlash } from "lucide-react"

import { cn } from "@/registry/naf/lib/utils"
import { Badge } from "@/registry/naf/ui/badge"
import { Button } from "@/registry/naf/ui/button"
import { PlatformIcon, isPlatformIconKey } from "@/registry/naf/ui/platform-icon"

// بطاقة منصة في شبكة مركز الهوية.
//
// أربع حالات ظاهرة. والخامسة — المخفية — ليست حالةً هنا: البطاقة لا تُبنى
// أصلاً، فلا يُلمَّح إلى وجود المنصة.
//
// تفريق تحمله الحالات ولا يُلغى: تعليق المنصة يعمّ الجميع فتُبهت البطاقة
// وتحمل شارة، أمّا حرمان المستخدم أو انتهاء وصوله فالبطاقة فيه كاملة والزرّ
// وحده معطّل — وإلا ظنّ القارئ أن المنصة متوقّفة وهي تعمل لغيره.
//
// المصطلحات من naf-terms.md والأيقونات من naf-icons.md.

export type PlatformCardState = "available" | "suspended" | "no-access" | "expired"

/** التدرّجات المعتمدة. تُستهلك في مُنتقي لوحة الآدمن — لا منتقي ألوان حر. */
export const PLATFORM_GRADIENTS = ["grad-1", "grad-2", "grad-3", "grad-4", "grad-5"] as const
export type PlatformGradient = (typeof PLATFORM_GRADIENTS)[number]

const GRADIENT_CLASS: Record<PlatformGradient, string> = {
  "grad-1": "naf-grad-1",
  "grad-2": "naf-grad-2",
  "grad-3": "naf-grad-3",
  "grad-4": "naf-grad-4",
  "grad-5": "naf-grad-5",
}

const TERMS = {
  enter: "دخول",
  disabled: "معطّلة",
  noAccess: "لا تملك صلاحية الوصول لهذه المنصة",
  expired: "انتهت صلاحية وصولك",
}

export interface PlatformCardProps extends React.HTMLAttributes<HTMLDivElement> {
  nameAr: string
  description?: string | null
  logoUrl?: string | null
  /** ترويسة تملأ رأس البطاقة فتحلّ محلّ التدرّج والشعار والحروف معاً. */
  bannerUrl?: string | null
  /**
   * مفتاح أيقونة المنصة من المجموعة المغلقة (naf-icons.md) — الأيقونة
   * نفسها التي في شريط المنصات. حين تُختار تكون هي وجهَ المنصة: يسقط
   * التدرّج والشعار، وتظهر الأيقونة كبيرةً على سطحٍ محايد. والترويسة وحدها
   * تتقدّم عليها.
   */
  icon?: string | null
  gradToken: string
  state: PlatformCardState
  /** سبب التعليق أو سبب الحرمان، كما كتبه مسؤول النظام. يُعرض كما هو. */
  note?: string | null
  /** وجهة الزرّ حين تكون المنصة متاحة — /go/:platformId */
  href: string
  /**
   * يُنادى عند ضغطةٍ تفتح الوجهة في اللسان نفسه، وعندها وحدها.
   *
   * موضعه هنا لا عند المستهلك لأن شرط «اللسان نفسه» يُفحص مرة واحدة:
   * ضغطةٌ بزرّ أوسط أو مع Ctrl أو Cmd أو Shift تفتح لساناً جديداً ويبقى
   * القارئ في الشبكة — فطبقةُ انتقالٍ تظهر له عندئذٍ تغطّي صفحةً لن
   * تُغادَر، ولا شيء يزيلها. وكلُّ مستهلكٍ يفحص ذلك بنفسه ينساه مرة.
   *
   * والرابط يبقى رابطاً: لا `preventDefault` هنا، فالتصفّح يتمّ كما هو
   * ولو تعطّل التنفيذ. والمستهلك يعرض ما يشاء ولا يعترض التحويلة.
   */
  onEnter?: (event: React.MouseEvent<HTMLAnchorElement>) => void
}

export const PlatformCard = React.forwardRef<HTMLDivElement, PlatformCardProps>(
  (
    {
      nameAr,
      description,
      logoUrl,
      bannerUrl,
      icon,
      gradToken,
      state,
      note,
      href,
      onEnter,
      className,
      ...props
    },
    ref
  ) => {
    const gradientClass =
      GRADIENT_CLASS[gradToken as PlatformGradient] ?? GRADIENT_CLASS["grad-1"]
    /* الترتيب: الترويسة، ثم الأيقونة، ثم الشعار على التدرّج، ثم الحروف على
       التدرّج. والأيقونة قبل الشعار لأنها ما يراه القارئ في الشريط — منصةٌ
       بوجهين، أيقونةٍ هنا وشعارٍ هناك، لا تُعرف أنها واحدة. */
    const hasIcon = isPlatformIconKey(icon)
    const header = bannerUrl ? "banner" : hasIcon ? "icon" : "gradient"
    const suspended = state === "suspended"
    const available = state === "available"

    // النصّ المعروض تحت الزرّ: سبب مكتوب إن وُجد، وإلا النصّ المسجّل للحالة.
    const reason = suspended
      ? note
      : state === "no-access"
        ? (note ?? TERMS.noAccess)
        : state === "expired"
          ? TERMS.expired
          : null

    return (
      <div
        ref={ref}
        className={cn(
          "flex flex-col overflow-hidden rounded-lg border border-border bg-card text-start shadow-sm",
          // الإبهات للمنصة المعطّلة وحدها — لا لحرمان قارئ بعينه.
          suspended && "opacity-60",
          className
        )}
        {...props}
      >
        {/* رأس البطاقة: ترويسةٌ إن رُفعت، وإلا التدرّج ومعه الشعار أو الحروف.
            وارتفاعه ثابت في الحالتين — كان يتبع محتواه فتقصر بطاقةُ الحروف
            عن بطاقة الشعار في الصفّ الواحد، والترويسة تجعل التفاوت صارخاً. */}
        <div
          className={cn(
            "h-28 shrink-0",
            header === "gradient" && gradientClass,
            /* سطحٌ محايد لا تدرّج: الأيقونة وحدها وجهُ المنصة. و`muted` مع
               `foreground` زوجٌ مضمون في الوضعين. */
            header === "icon" && "flex items-center justify-center bg-muted text-foreground"
          )}
        >
          {header === "banner" ? (
            /* الوصف فارغ عمداً: اسم المنصة يليها نصّاً، ووصفُها ثانيةً
               يجعل قارئ الشاشة ينطق الاسم مرتين. */
            <img src={bannerUrl ?? undefined} alt="" className="size-full object-cover" />
          ) : header === "icon" ? (
            <PlatformIcon icon={icon} name={nameAr} size={48} />
          ) : (
            <div className="flex size-full items-center justify-center">
              {logoUrl ? (
                <img src={logoUrl} alt="" className="size-16 object-contain" />
              ) : (
                /* الحروف على خانةٍ من السطح العميق لا على التدرّج مباشرةً:
                   النصّ الأبيض على التدرّجات قيس في الوضع الداكن بين 2.77
                   و3.56 — دون 4.5. والخانة تحمل تباينها معها أيّاً كان
                   التدرّج تحتها. */
                <span className="flex size-14 items-center justify-center rounded-md bg-surface-deep text-surface-deep-foreground">
                  <PlatformIcon name={nameAr} size={28} className="text-lg" />
                </span>
              )}
            </div>
          )}
        </div>

        <div className="flex flex-1 flex-col gap-3 p-4">
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-semibold text-foreground">{nameAr}</h3>
            {/* الشارة الافتراضية محايدة اللون، وهي المطابقة لـmuted-foreground
                المسجّل لحالة «معطّل». والأيقونة معها إلزاماً لا زخرفة. */}
            {suspended ? (
              <Badge className="shrink-0">
                <CircleSlash aria-hidden="true" />
                {TERMS.disabled}
              </Badge>
            ) : null}
          </div>

          {/* سطران بارتفاع ثابت حتى تتساوى البطاقات مهما اختلفت الأوصاف. */}
          <p className="line-clamp-2 min-h-12 text-sm text-muted-foreground">{description ?? ""}</p>

          {available ? (
            <Button asChild className="w-full">
              <a
                href={href}
                onClick={(event) => {
                  /* اللسان نفسه وحده: الزرّ الأيسر بلا مُعدِّل. وما عداه
                     يفتح لساناً جديداً ويبقى القارئ هنا. و`defaultPrevented`
                     يُحترم — مستمعٌ سابق ألغى التصفّح فلا انتقال يُعلن. */
                  if (!onEnter) return
                  if (event.defaultPrevented) return
                  if (event.button !== 0) return
                  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
                  onEnter(event)
                }}
              >
                {TERMS.enter}
              </a>
            </Button>
          ) : (
            <Button disabled className="w-full">
              {TERMS.enter}
            </Button>
          )}

          {reason ? (
            <p className="flex items-start gap-1.5 text-sm text-muted-foreground">
              {state === "expired" ? (
                <CalendarX aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
              ) : null}
              <span>{reason}</span>
            </p>
          ) : null}
        </div>
      </div>
    )
  }
)
PlatformCard.displayName = "PlatformCard"
