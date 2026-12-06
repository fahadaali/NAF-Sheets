import * as React from "react"

import { cn } from "@/registry/naf/lib/utils"

// ترويسة الصفحة — أوّل ما في مساحة العمل: عنوان الصفحة، وسطرٌ يشرحها، وأزرارها.
//
// موضعها في السجلّ لأن كل منصة كانت تبني عنوانها بمقاسٍ ومسافةٍ تخصّها؛
// والعنوان هو ما يجيب «ماذا أفعل هنا؟» في الطبقة الثالثة من الهيكل، فيجب
// أن يقع في الموضع نفسه وبالمقاس نفسه في المنصات كلها.
//
// وتحتها (children) ما يقسّم الصفحة: التبويبات من naf-tabs. فالتنقّل بين
// أجزاء الصفحة يبقى تحت عنوانها، لا في لوحة الأقسام ولا في صفحة جديدة.
//
// لا هوامش خارجية: المسافة حولها مسؤولية الأب.

export interface PageHeaderProps extends Omit<React.HTMLAttributes<HTMLElement>, "title"> {
  /** اسم الصفحة — اسم القسم نفسه في لوحة الأقسام، من naf-terms.md. */
  title: React.ReactNode
  /** سطرٌ يشرح الصفحة. يُقصّ عند عرض محدود للقراءة (§٥). */
  description?: React.ReactNode
  /** أزرار الصفحة: الإجراء الرئيس أوّلاً ثم ما يليه. */
  actions?: React.ReactNode
}

export const PageHeader = React.forwardRef<HTMLElement, PageHeaderProps>(
  ({ title, description, actions, children, className, ...props }, ref) => (
    <header ref={ref} className={cn("flex flex-col gap-4", className)} {...props}>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex min-w-0 flex-col gap-1">
          <h1 className="text-3xl font-semibold text-foreground">{title}</h1>
          {description ? (
            <p className="max-w-prose text-base text-muted-foreground">{description}</p>
          ) : null}
        </div>
        {/* min-w-0 لا shrink-0: الأزرار الكثيرة تلتفّ داخل عرض الشاشة بدل أن
            تفيض أفقياً عند 375. */}
        {actions ? <div className="flex min-w-0 flex-wrap items-center gap-2">{actions}</div> : null}
      </div>
      {children}
    </header>
  )
)
PageHeader.displayName = "PageHeader"
