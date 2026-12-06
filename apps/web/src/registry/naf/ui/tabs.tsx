"use client"

import * as React from "react"

import { cn } from "@/registry/naf/lib/utils"

// التبويبات — تقسيم الصفحة الواحدة إلى أجزاء بلا انتقال إلى صفحة أخرى.
//
// الطبقات الثلاث تجيب كلٌّ عن سؤال، والتبويبات داخل الثالثة: «أيّ جزء من
// هذه الصفحة؟». فلا تُستعمل للانتقال بين أقسام المنصة — ذاك عمل لوحة
// الأقسام — ولا تتجاوز سطرها: ما زاد عن العرض يتمرّر أفقياً ولا ينطوي سطرين.
//
// صورتان:
//   Tabs / TabsList / TabsTrigger / TabsContent — الأجزاء في الصفحة نفسها،
//     بنمط tablist كاملاً: الأسهم تتنقّل، وTab يخرج إلى المحتوى.
//   tabLinkClassName — حين يكون لكل جزء عنوانه في الموجّه. تبني المنصة
//     الرابط بموجّهها وتأخذ الصنف، كما في navLinkClassName من الهيكل.
//
// الأسهم تتبع الاتجاه: في RTL السهم الأيسر إلى التالي، لأن التالي يساراً.

interface TabsContextValue {
  value: string
  setValue: (value: string) => void
  baseId: string
}

const TabsContext = React.createContext<TabsContextValue | null>(null)

/** معرّفٌ من قيمة التبويب: المسافة تجعل `aria-controls` قائمةَ معرّفين. */
function idPart(value: string): string {
  return encodeURIComponent(value.trim()).replace(/%/g, "_")
}

function useTabs(): TabsContextValue {
  const ctx = React.useContext(TabsContext)
  if (!ctx) throw new Error("مكوّنات التبويبات تُستعمل داخل Tabs وحدها")
  return ctx
}

interface TabsBaseProps extends Omit<React.HTMLAttributes<HTMLDivElement>, "defaultValue"> {
  onValueChange?: (value: string) => void
}

/**
 * `value` أو `defaultValue` — أحدهما إلزامي. تبويباتٌ بلا قيمة لا تبويبَ
 * حالياً فيها: كل زرّ خارج ترتيب Tab فلا تُبلغ بلوحة المفاتيح، وكل لوحة مخفيّة.
 */
export type TabsProps = TabsBaseProps &
  ({ value: string; defaultValue?: never } | { value?: undefined; defaultValue: string })

export const Tabs = React.forwardRef<HTMLDivElement, TabsProps>(
  ({ value, defaultValue = "", onValueChange, className, ...props }, ref) => {
    const [inner, setInner] = React.useState(defaultValue)
    const current = value ?? inner
    const baseId = React.useId()
    const setValue = React.useCallback(
      (next: string) => {
        if (value === undefined) setInner(next)
        onValueChange?.(next)
      },
      [value, onValueChange]
    )
    return (
      <TabsContext.Provider value={{ value: current, setValue, baseId }}>
        <div ref={ref} className={cn("flex flex-col gap-4", className)} {...props} />
      </TabsContext.Provider>
    )
  }
)
Tabs.displayName = "Tabs"

/** الشريط: سطحٌ مكتوم وتحته الأزرار. يتمرّر أفقياً إذا ضاق. */
const LIST_CLASS =
  "inline-flex w-fit max-w-full items-center gap-1 overflow-x-auto rounded-md bg-muted p-1"

/** الزرّ والرابط بصورة واحدة — الحالي صفٌّ مرفوع لا ملوّن، كما في لوحة الأقسام. */
const TRIGGER_CLASS = cn(
  "inline-flex h-8 shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-sm px-3",
  "text-sm font-medium text-muted-foreground transition-colors",
  "hover:text-foreground",
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
  "focus-visible:ring-offset-background",
  "[&_svg]:size-4 [&_svg]:shrink-0"
)

const TRIGGER_ACTIVE_CLASS = "bg-card text-foreground font-semibold shadow-active"

export const TabsList = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  ({ className, onKeyDown, ...props }, ref) => (
    <div
      ref={ref}
      role="tablist"
      className={cn(LIST_CLASS, className)}
      onKeyDown={(e) => {
        onKeyDown?.(e)
        if (e.defaultPrevented) return
        const tabs = Array.from(
          e.currentTarget.querySelectorAll<HTMLButtonElement>('[role="tab"]:not([disabled])')
        )
        const index = tabs.indexOf(document.activeElement as HTMLButtonElement)
        if (index === -1) return
        const rtl = getComputedStyle(e.currentTarget).direction === "rtl"
        const step =
          e.key === "ArrowLeft" ? (rtl ? 1 : -1) : e.key === "ArrowRight" ? (rtl ? -1 : 1) : 0
        let next = -1
        if (step) next = (index + step + tabs.length) % tabs.length
        else if (e.key === "Home") next = 0
        else if (e.key === "End") next = tabs.length - 1
        if (next === -1) return
        const tab = tabs[next]
        if (!tab) return
        e.preventDefault()
        tab.focus()
        tab.click()
      }}
      {...props}
    />
  )
)
TabsList.displayName = "TabsList"

export interface TabsTriggerProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  value: string
}

export const TabsTrigger = React.forwardRef<HTMLButtonElement, TabsTriggerProps>(
  ({ value, className, onClick, ...props }, ref) => {
    const ctx = useTabs()
    const active = ctx.value === value
    return (
      <button
        ref={ref}
        type="button"
        role="tab"
        id={`${ctx.baseId}-tab-${idPart(value)}`}
        aria-controls={`${ctx.baseId}-panel-${idPart(value)}`}
        aria-selected={active}
        tabIndex={active ? 0 : -1}
        className={cn(TRIGGER_CLASS, active && TRIGGER_ACTIVE_CLASS, className)}
        onClick={(e) => {
          onClick?.(e)
          if (e.defaultPrevented) return
          ctx.setValue(value)
          // تبويبٌ خارج المرئيّ من شريطٍ متمرّر يُسحب إلى النظر
          e.currentTarget.scrollIntoView({ block: "nearest", inline: "nearest" })
        }}
        {...props}
      />
    )
  }
)
TabsTrigger.displayName = "TabsTrigger"

export interface TabsContentProps extends React.HTMLAttributes<HTMLDivElement> {
  value: string
}

export const TabsContent = React.forwardRef<HTMLDivElement, TabsContentProps>(
  ({ value, className, ...props }, ref) => {
    const ctx = useTabs()
    const active = ctx.value === value
    return (
      <div
        ref={ref}
        role="tabpanel"
        id={`${ctx.baseId}-panel-${idPart(value)}`}
        aria-labelledby={`${ctx.baseId}-tab-${idPart(value)}`}
        hidden={!active}
        tabIndex={0}
        className={cn(
          "rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
          className
        )}
        {...props}
      />
    )
  }
)
TabsContent.displayName = "TabsContent"

/** صنف شريط التبويبات حين تكون روابط — يُوضع على `<nav>`. */
export function tabListClassName(className?: string): string {
  return cn(LIST_CLASS, className)
}

/** صنف تبويبٍ هو رابط. المنصة تبنيه بموجّهها وتضع `aria-current="page"` على الحالي. */
export function tabLinkClassName(isActive?: boolean, className?: string): string {
  return cn(TRIGGER_CLASS, isActive && TRIGGER_ACTIVE_CLASS, className)
}
