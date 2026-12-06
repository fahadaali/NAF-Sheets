"use client"

import * as React from "react"
import { createPortal } from "react-dom"
import { Check, CircleAlert } from "lucide-react"

import { Alert } from "@/registry/naf/ui/alert"

/* ═══ رسالةٌ عابرة ═══
 *
 * naf-terms.md §٤: خطأُ الحفظ والحذف، والنجاح، لا يُطرحان في نافذة توقف
 * القارئ، بل رسالةٌ تظهر ثم تذهب. منقولةٌ من «إدارة العملاء» بإصلاحين:
 *
 * - النبرة تُمرَّر صراحةً ولا تُستنتج من النصّ: استنتاجُها من أوّل كلمة
 *   يتعطّل بصمتٍ حين تتغيّر الصياغة في القاموس.
 * - الخطأ `role="alert"` يُعلَن في الحال، والنجاح `role="status"` يُعلَن
 *   بهدوء — كما في `FieldMessage`، وبأيقونتيه: `Check` و`CircleAlert`.
 *
 * في طبقةٍ ثابتة أسفل الشاشة لا في موضعها من الصفحة: خطأ الحفظ يقع والنموذج
 * مفتوح، ورسالةٌ في الصفحة تحت النافذة لا تُرى. وحاشيتها `.naf-notice-layer`
 * من `naf-app-shell.css`: على الجوال ترتفع فوق الشريط السفلي ولا تحجبه. */

const NOTICE_MS = 4000

export type NoticeTone = "success" | "error"

interface Notice {
  /** نصٌّ، أو نصٌّ فيه رقمٌ معزول: «تمت المزامنة — عدد الحسابات: <bdi>N</bdi>». سطرٌ واحد. */
  text: React.ReactNode
  tone: NoticeTone
}

export function useNotice() {
  const [notice, setNotice] = React.useState<Notice | null>(null)
  const timer = React.useRef<number | undefined>(undefined)

  const show = React.useCallback((text: React.ReactNode, tone: NoticeTone) => {
    window.clearTimeout(timer.current)
    setNotice({ text, tone })
    timer.current = window.setTimeout(() => setNotice(null), NOTICE_MS)
  }, [])

  React.useEffect(() => () => window.clearTimeout(timer.current), [])

  const view = notice
    ? createPortal(
        <div className="naf-notice-layer pointer-events-none fixed inset-x-0 bottom-0 z-50 flex justify-center">
          <Alert
            variant={notice.tone === "error" ? "destructive" : "success"}
            role={notice.tone === "error" ? "alert" : "status"}
            className="pointer-events-auto max-w-dialog-narrow shadow-lg"
          >
            {notice.tone === "error" ? <CircleAlert aria-hidden="true" /> : <Check aria-hidden="true" />}
            <span>{notice.text}</span>
          </Alert>
        </div>,
        document.body
      )
    : null

  return { show, view }
}
