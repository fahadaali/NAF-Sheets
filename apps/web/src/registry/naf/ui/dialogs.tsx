"use client"

import * as React from "react"

import { Button } from "@/registry/naf/ui/button"
import { Input } from "@/registry/naf/ui/input"
import { FieldMessage } from "@/registry/naf/ui/field"
import { RiyalSymbol } from "@/registry/naf/currency/money"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/registry/naf/ui/dialog"

/**
 * بدائل `confirm` و`prompt` و`alert` في نافذة المنصة.
 *
 * مربّع المتصفح يفتح بخطّ النظام وأزرارٍ بلغة المتصفح، ولا يقبل عنواناً ولا
 * زرّاً باسم الفعل، ولا يتبع الاتجاه ولا الوضع (naf-terms §٤ «السؤال يُطرح في
 * نافذة المنصة»). هذه بالشكل نفسه — وعدٌ يُنتظر — لكن في `Dialog`: عنوانٌ هو
 * الفعل، ووصفٌ يقول الأثر، و[إلغاء] [الفعل].
 *
 * يُركَّب `DialogHost` مرّةً واحدة في جذر التطبيق، وتناديه الشاشات:
 *
 * @example
 *   if (await confirmDialog({ title: "حذف العميل", description: "…", confirmLabel: "حذف", destructive: true })) …
 *   const amount = await promptDialog({ title: "تجديد العقد", fieldLabel: "مبلغ الدفعة", confirmLabel: "تجديد", amount: true })
 *
 * أوّلُ من بناه «إدارة العملاء» (naf-manger)، ونُقل إلى السجلّ لأن كل منصةٍ
 * فيها مربّع متصفحٍ واحد على الأقل.
 */

interface BaseRequest {
  title: string
  description?: React.ReactNode
}
interface ConfirmRequest extends BaseRequest {
  kind: "confirm"
  /** اسم الفعل على الزرّ — «حذف»، «أرشفة» — لا «نعم». */
  confirmLabel: string
  destructive?: boolean
  resolve: (value: boolean) => void
}
interface AlertRequest extends BaseRequest {
  kind: "alert"
  resolve: () => void
}
interface PromptRequest extends BaseRequest {
  kind: "prompt"
  confirmLabel: string
  fieldLabel: string
  defaultValue?: string
  /** حقل مبلغ: رمز الريال داخل الحقل على طرفه، والاسم بلا «بالريال» (naf-terms §٥). */
  amount?: boolean
  /** حقلٌ لا يُترك فارغاً: زرّ الفعل معطّل ما دام الحقل بلا نصّ — «السبب» في سحب الوصول. */
  required?: boolean
  /** فعلٌ هدّام: زرّ الفعل بلون `destructive` كما في التأكيد. */
  destructive?: boolean
  /**
   * يتحقّق من القيمة عند الإرسال: يعيد نصّ الخطأ المسجّل («أدخل بريداً
   * إلكترونياً صحيحاً») أو null. الخطأ تحت الحقل بـ`FieldMessage`، والنافذة
   * تبقى مفتوحة، ويزول الخطأ حين تتغيّر القيمة.
   */
  validate?: (value: string) => string | null
  resolve: (value: string | null) => void
}
type DialogRequest = ConfirmRequest | AlertRequest | PromptRequest
type Options<T extends DialogRequest> = Omit<T, "kind" | "resolve">

let enqueue: ((request: DialogRequest) => void) | null = null

/** يفتح نافذة تأكيد، ويَعِد بـ`true` إن اختار القارئ الفعل. بلا `DialogHost` يَعِد بـ`false`. */
function confirmDialog(options: Options<ConfirmRequest>): Promise<boolean> {
  return new Promise((resolve) => {
    if (!enqueue) return resolve(false)
    enqueue({ ...options, kind: "confirm", resolve })
  })
}

/** يفتح نافذة تنبيهٍ بزرّ «إغلاق» واحد. */
function alertDialog(options: Options<AlertRequest>): Promise<void> {
  return new Promise((resolve) => {
    if (!enqueue) return resolve()
    enqueue({ ...options, kind: "alert", resolve })
  })
}

/** يفتح نافذةً بحقلٍ واحد، ويَعِد بقيمته أو بـ`null` إن أُلغيت. */
function promptDialog(options: Options<PromptRequest>): Promise<string | null> {
  return new Promise((resolve) => {
    if (!enqueue) return resolve(null)
    enqueue({ ...options, kind: "prompt", resolve })
  })
}

function DialogHost() {
  const [queue, setQueue] = React.useState<DialogRequest[]>([])
  const current = queue[0] ?? null
  const [value, setValue] = React.useState("")
  // القيمة تُعاد عند تبدّل الطلب أثناء الرسم لا في أثرٍ بعده،
  // فلا يُرسم الحقل لحظةً بقيمة الطلب السابق.
  const [shown, setShown] = React.useState<DialogRequest | null>(null)
  const [error, setError] = React.useState<string | null>(null)
  const errorId = React.useId()
  if (current !== shown) {
    setShown(current)
    setValue(current?.kind === "prompt" ? (current.defaultValue ?? "") : "")
    setError(null)
  }

  React.useEffect(() => {
    enqueue = (request) => setQueue((q) => [...q, request])
    return () => {
      enqueue = null
    }
  }, [])

  const blocked = current?.kind === "prompt" && !!current.required && !value.trim()

  const finish = (answer: boolean) => {
    if (!current) return
    if (answer && blocked) return
    if (answer && current.kind === "prompt" && current.validate) {
      const problem = current.validate(value)
      if (problem) {
        setError(problem)
        return
      }
    }
    if (current.kind === "confirm") current.resolve(answer)
    else if (current.kind === "alert") current.resolve()
    else current.resolve(answer ? value : null)
    setQueue((q) => (q[0] === current ? q.slice(1) : q))
  }

  return (
    <Dialog open={!!current} onOpenChange={(open) => !open && finish(false)}>
      {current && (
        <DialogContent>
          <form
            onSubmit={(event) => {
              event.preventDefault()
              finish(true)
            }}
            className="space-y-4"
          >
            <DialogHeader>
              <DialogTitle>{current.title}</DialogTitle>
              {current.description && <DialogDescription>{current.description}</DialogDescription>}
            </DialogHeader>

            {current.kind === "prompt" && (
              <div className="space-y-2">
              <label className="block space-y-2">
                <span className="block text-sm font-medium text-foreground">{current.fieldLabel}</span>
                <span className="relative block">
                  <Input
                    autoFocus
                    required={current.required}
                    inputMode={current.amount ? "decimal" : undefined}
                    value={value}
                    onChange={(event) => {
                      setValue(event.target.value)
                      setError(null)
                    }}
                    aria-invalid={error ? true : undefined}
                    aria-describedby={error ? errorId : undefined}
                    className={current.amount ? "pe-10 tabular-nums" : undefined}
                  />
                  {current.amount && (
                    <RiyalSymbol className="pointer-events-none absolute inset-y-0 end-3 flex items-center text-muted-foreground" />
                  )}
                </span>
              </label>
              {error && (
                <FieldMessage id={errorId} tone="error">
                  {error}
                </FieldMessage>
              )}
              </div>
            )}

            <DialogFooter>
              {current.kind === "alert" ? (
                <Button type="submit">إغلاق</Button>
              ) : (
                <>
                  <Button type="button" variant="outline" onClick={() => finish(false)}>
                    إلغاء
                  </Button>
                  <Button
                    type="submit"
                    disabled={blocked}
                    variant={current.destructive ? "destructive" : "default"}
                  >
                    {current.confirmLabel}
                  </Button>
                </>
              )}
            </DialogFooter>
          </form>
        </DialogContent>
      )}
    </Dialog>
  )
}

export { DialogHost, confirmDialog, alertDialog, promptDialog }
