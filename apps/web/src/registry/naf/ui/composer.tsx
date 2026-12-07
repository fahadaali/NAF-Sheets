"use client"

import * as React from "react"
import { Send } from "lucide-react"

import { cn } from "@/registry/naf/lib/utils"
import { Button } from "@/registry/naf/ui/button"

// صندوق الكتابة: حقلٌ ينمو مع النصّ داخل إطارٍ واحد يحمل أدواته وزرّ الإرسال.
//
// ليس Textarea بإطارٍ حوله. الحقل هنا بلا حدٍّ ولا حلقة، والإطار هو الذي
// يُرى ويأخذ التركيز. فلو أخذ الحقل حلقته لظهرت حلقةٌ داخل حدٍّ يحيط بالأدوات
// معها، ولبدا زرّ الإرسال خارج ما يُكتب فيه. فالحلقة على الإطار بـfocus-within
// وبالرمز نفسه: ring-2 ring-ring ring-offset-2 (§٤).
//
// Enter يرسل، وShift+Enter سطرٌ جديد. ولا يرسل Enter أثناء التركيب
// (isComposing): لوحاتُ الإدخال التي تركّب الحرف قبل إثباته تُنهي التركيب
// بـEnter، فلو أُرسل عندها ذهب نصٌّ لم يكتمل.
//
// الحقل ينمو حتى max-h-60 ثم يتمرّر. والإطار rounded-lg لأنه سطحٌ بحجم
// البطاقة. وأيقونة Send تُقلب في RTL من naf-app-shell.css، فلا تقلبها هنا.

export interface ComposerProps
  extends Omit<React.TextareaHTMLAttributes<HTMLTextAreaElement>, "value" | "onChange" | "onSubmit"> {
  value: string
  onValueChange: (value: string) => void
  /** يُستدعى بالنصّ مُشذَّباً. لا يُستدعى بنصٍّ فارغ. */
  onSubmit: (value: string) => void
  /** نائبٌ من naf-terms.md. وهو اسم الحقل لقارئ الشاشة أيضاً. */
  placeholder: string
  /** جارٍ إرسالٌ أو توليد: الكتابة تبقى، والإرسال يتعطّل. */
  busy?: boolean
  /** أدواتٌ قبل زرّ الإرسال: إرفاق، إدخال صوتي، اختيار. أزرار icon-sm من السجل. */
  tools?: React.ReactNode
  /** ما فوق الحقل: مرفقاتٌ مختارة، أو سطرُ سياق. */
  attachments?: React.ReactNode
  /** اسم زرّ الإرسال. الافتراضي «إرسال» من naf-terms.md. */
  submitLabel?: string
  className?: string
}

export const Composer = React.forwardRef<HTMLTextAreaElement, ComposerProps>(
  (
    {
      value,
      onValueChange,
      onSubmit,
      placeholder,
      busy = false,
      disabled = false,
      tools,
      attachments,
      submitLabel = "إرسال",
      className,
      onKeyDown,
      ...props
    },
    ref
  ) => {
    const innerRef = React.useRef<HTMLTextAreaElement | null>(null)
    React.useImperativeHandle(ref, () => innerRef.current as HTMLTextAreaElement)

    // ينمو مع النصّ: يُعاد قياسه كلما تغيّرت القيمة، ومنها التفريغ بعد الإرسال.
    React.useLayoutEffect(() => {
      const el = innerRef.current
      if (!el) return
      el.style.height = "auto"
      el.style.height = `${el.scrollHeight}px`
    }, [value])

    const text = value.trim()
    const canSubmit = text.length > 0 && !busy && !disabled

    const submit = () => {
      if (canSubmit) onSubmit(text)
    }

    return (
      <div
        className={cn(
          "flex flex-col gap-2 rounded-lg border border-border bg-card p-3 shadow-xs transition-colors",
          "focus-within:ring-2 focus-within:ring-ring focus-within:ring-offset-2 focus-within:ring-offset-background",
          disabled && "opacity-50",
          className
        )}
      >
        {attachments}
        <textarea
          ref={innerRef}
          rows={1}
          aria-label={placeholder}
          placeholder={placeholder}
          value={value}
          disabled={disabled}
          onChange={(e) => onValueChange(e.target.value)}
          onKeyDown={(e) => {
            onKeyDown?.(e)
            if (e.defaultPrevented) return
            if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
              e.preventDefault()
              submit()
            }
          }}
          // الحلقة على الإطار لا على الحقل — انظر أعلى الملف.
          className="max-h-60 w-full resize-none overflow-y-auto bg-transparent px-1 text-base text-foreground outline-none placeholder:text-muted-foreground disabled:cursor-not-allowed"
          {...props}
        />
        <div className="flex items-center gap-1">
          {tools}
          <Button
            type="button"
            size="icon-md"
            className="ms-auto"
            aria-label={submitLabel}
            title={submitLabel}
            disabled={!canSubmit}
            onClick={submit}
          >
            <Send aria-hidden="true" />
          </Button>
        </div>
      </div>
    )
  }
)
Composer.displayName = "Composer"
