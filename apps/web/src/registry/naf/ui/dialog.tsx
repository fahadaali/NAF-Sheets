"use client"

import * as React from "react"
import * as DialogPrimitive from "@radix-ui/react-dialog"
import { X } from "lucide-react"

import { cn } from "@/registry/naf/lib/utils"

const Dialog = DialogPrimitive.Root
const DialogTrigger = DialogPrimitive.Trigger
const DialogPortal = DialogPrimitive.Portal
const DialogClose = DialogPrimitive.Close

const DialogOverlay = React.forwardRef<
  React.ComponentRef<typeof DialogPrimitive.Overlay>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Overlay>
>(({ className, ...props }, ref) => (
  <DialogPrimitive.Overlay
    ref={ref}
    // ‎--overlay‎ لا ‎foreground/40‎: الثانية تصير فاتحة في الوضع الداكن.
    className={cn("fixed inset-0 z-50 bg-overlay", className)}
    {...props}
  />
))
DialogOverlay.displayName = DialogPrimitive.Overlay.displayName

// التوسيط بحاويةٍ ثابتة inset-4 تتوسّطها النافذة — لا خصائص اتجاهية فيزيائية.
// والنافذة max-h-full من الحاوية لا من الشاشة، فالطويلة منها تقف عند هامش
// ‎--space-4‎ من الحافتين وتُمرَّر داخلها. والحاوية لا تلتقط النقر، فالنقر
// خارج النافذة يصل الغطاء ويغلقها.
// والعرض ‎max-w-dialog-narrow‎ افتراضياً؛ ونافذة النموذج تمرّر
// ‎max-w-dialog-default‎، وقارئ المستند أو النموذج ذو المعاينة الحيّة ‎max-w-dialog-wide‎. ولا
// ‎max-h-[…vh]‎: الحاوية تحدّها.
const DialogContent = React.forwardRef<
  React.ComponentRef<typeof DialogPrimitive.Content>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Content> & {
    closeLabel?: string
    /**
     * يرسم زرّ الإغلاق X في آخر الرأس. الافتراضي true.
     * false لنافذةٍ يحتلّ ذلك الموضعَ فيها إجراءٌ آخر، كنافذة معاينة بطاقة
     * المحفظة في naf-hr (naf-terms.md §١٦-٧). وحينئذٍ يجب أن تحمل النافذة
     * إغلاقاً ظاهراً من عندها — «إلغاء» داخل DialogClose — كي لا يبقى
     * القارئ بلا مخرج. ويبقى Escape والنقر خارجها يغلقانها كما هما.
     */
    showClose?: boolean
  }
>(({ className, children, closeLabel = "إغلاق", showClose = true, ...props }, ref) => (
  <DialogPortal>
    <DialogOverlay />
    <div className="pointer-events-none fixed inset-4 z-50 flex items-center justify-center">
      <DialogPrimitive.Content
        ref={ref}
        className={cn(
          "pointer-events-auto relative max-h-full w-full max-w-dialog-narrow overflow-y-auto",
          // الحوار ثالث الأسطح الزجاجية الثلاثة (CLAUDE.md §٦). و‎--glass‎ يصير
          // معتماً وحده لمن طلب تقليل الشفافية ولمتصفّحٍ بلا تمويه.
          "glass-text flex flex-col gap-4 rounded-lg border border-glass-border bg-glass-dialog p-6 backdrop-blur-glass",
          "text-start text-foreground shadow-glass",
          className
        )}
        {...props}
      >
        {children}
        {showClose && (
          <DialogPrimitive.Close
            className={cn(
              "absolute top-4 end-4 inline-flex size-8 items-center justify-center rounded-sm",
              "text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
              "focus-visible:ring-offset-2 focus-visible:ring-offset-background"
            )}
          >
            <X className="size-5" aria-hidden="true" />
            <span className="sr-only">{closeLabel}</span>
          </DialogPrimitive.Close>
        )}
      </DialogPrimitive.Content>
    </div>
  </DialogPortal>
))
DialogContent.displayName = DialogPrimitive.Content.displayName

const DialogHeader = ({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) => (
  <div className={cn("flex flex-col gap-1.5 pe-10 text-start", className)} {...props} />
)
DialogHeader.displayName = "DialogHeader"

const DialogFooter = ({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) => (
  <div className={cn("flex flex-col-reverse gap-3 sm:flex-row sm:justify-end", className)} {...props} />
)
DialogFooter.displayName = "DialogFooter"

const DialogTitle = React.forwardRef<
  React.ComponentRef<typeof DialogPrimitive.Title>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Title>
>(({ className, ...props }, ref) => (
  <DialogPrimitive.Title
    ref={ref}
    className={cn("text-lg font-semibold", className)}
    {...props}
  />
))
DialogTitle.displayName = DialogPrimitive.Title.displayName

const DialogDescription = React.forwardRef<
  React.ComponentRef<typeof DialogPrimitive.Description>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Description>
>(({ className, ...props }, ref) => (
  <DialogPrimitive.Description
    ref={ref}
    className={cn("text-sm text-muted-foreground", className)}
    {...props}
  />
))
DialogDescription.displayName = DialogPrimitive.Description.displayName

export {
  Dialog,
  DialogPortal,
  DialogOverlay,
  DialogTrigger,
  DialogClose,
  DialogContent,
  DialogHeader,
  DialogFooter,
  DialogTitle,
  DialogDescription,
}
