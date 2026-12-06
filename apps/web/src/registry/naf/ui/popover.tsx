"use client"

import * as React from "react"
import * as PopoverPrimitive from "@radix-ui/react-popover"

import { cn } from "@/registry/naf/lib/utils"

// لوحة منبثقة تتعلّق بعنصرٍ يفتحها: منتقي تاريخ، منتقي لون، فرز.
// ليست النافذة (dialog): لا طبقة خلفها، ولا تحبس الصفحة.
//
// تُرسم في portal فلا تقصّها حاوية بـ overflow، وتنقلب إلى الجهة الأخرى
// إن لم تتّسع، وتبقى داخل الشاشة بهامش ‎--space-2‎ (collisionPadding 8).
// وتُغلق بـ Esc وبالنقر خارجها، ويعود التركيز إلى ما فتحها.
//
// align="start" افتراضياً: تبدأ من بداية سطر المُطلِق في الاتجاهين.
// ليست زجاجاً — الزجاج لأربعة أسطح فقط (§٦)؛ هذه ‎--popover‎.
//
// لوحةٌ تعمل على نصٍّ محدَّد (لون النصّ في شريط التنسيق) تمرّر
// onOpenAutoFocus={(e) => e.preventDefault()} و onCloseAutoFocus مثلها،
// فلا ينتقل التركيز إليها ولا يضيع تحديد النصّ في المحرّر. ويبقى Esc
// والنقر خارجها كما هما.

const Popover = PopoverPrimitive.Root
const PopoverTrigger = PopoverPrimitive.Trigger
const PopoverAnchor = PopoverPrimitive.Anchor
const PopoverClose = PopoverPrimitive.Close

const PopoverContent = React.forwardRef<
  React.ComponentRef<typeof PopoverPrimitive.Content>,
  React.ComponentPropsWithoutRef<typeof PopoverPrimitive.Content>
>(({ className, style, align = "start", sideOffset = 6, collisionPadding = 8, ...props }, ref) => (
  <PopoverPrimitive.Portal>
    <PopoverPrimitive.Content
      ref={ref}
      align={align}
      sideOffset={sideOffset}
      collisionPadding={collisionPadding}
      className={cn(
        "z-50 rounded-lg border border-border",
        "overflow-y-auto bg-popover p-3 text-start text-popover-foreground shadow-lg",
        "focus-visible:outline-none",
        className
      )}
      // لا تتّسع ولا تطول لأكثر مما بقي من الشاشة: Radix يقيسهما ويضعهما في
      // هذين المتغيّرين، وما زاد يُمرَّر داخل اللوحة.
      style={{
        maxWidth: "var(--radix-popover-content-available-width)",
        maxHeight: "var(--radix-popover-content-available-height)",
        ...style,
      }}
      {...props}
    />
  </PopoverPrimitive.Portal>
))
PopoverContent.displayName = PopoverPrimitive.Content.displayName

export { Popover, PopoverTrigger, PopoverAnchor, PopoverClose, PopoverContent }
