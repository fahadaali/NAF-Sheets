"use client"

import * as React from "react"
import * as TooltipPrimitive from "@radix-ui/react-tooltip"

import { cn } from "@/registry/naf/lib/utils"

// تلميحٌ قصير يسمّي ما لا نصّ ظاهراً له: زرّ أيقونة، أو علامة. يظهر عند
// التحويم وعند التركيز بلوحة المفاتيح، ويُغلق بـ Esc. لا يحمل إلا جملةً واحدة
// من naf-terms.md، ولا رابطاً ولا زرّاً: ما يُضغط لا يسكن تلميحاً يختفي.
//
// التلميح لا يغني عن الاسم: زرّ الأيقونة يبقى له aria-label، والتلميح يُري
// المبصر ما يسمعه قارئ الشاشة.
//
// ليس زجاجاً (§٦)؛ سطحه السطح العميق ونصّه ‎--surface-deep-foreground‎،
// فيبقى مقروءاً فوق أي سطح في الوضعين. و TooltipProvider مرّة واحدة في الجذر.

const TooltipProvider = ({
  delayDuration = 300,
  ...props
}: React.ComponentProps<typeof TooltipPrimitive.Provider>) => (
  <TooltipPrimitive.Provider delayDuration={delayDuration} {...props} />
)

const Tooltip = TooltipPrimitive.Root
const TooltipTrigger = TooltipPrimitive.Trigger

const TooltipContent = React.forwardRef<
  React.ComponentRef<typeof TooltipPrimitive.Content>,
  React.ComponentPropsWithoutRef<typeof TooltipPrimitive.Content>
>(({ className, sideOffset = 6, collisionPadding = 8, ...props }, ref) => (
  <TooltipPrimitive.Portal>
    <TooltipPrimitive.Content
      ref={ref}
      sideOffset={sideOffset}
      collisionPadding={collisionPadding}
      className={cn(
        "z-50 max-w-xs rounded-sm bg-surface-deep px-2 py-1 text-start text-xs",
        "text-surface-deep-foreground shadow-md",
        className
      )}
      {...props}
    />
  </TooltipPrimitive.Portal>
))
TooltipContent.displayName = TooltipPrimitive.Content.displayName

export { TooltipProvider, Tooltip, TooltipTrigger, TooltipContent }
