import { clsx, type ClassValue } from "clsx"
import { extendTailwindMerge } from "tailwind-merge"

// twMerge لا يعرف إلا مقاسات Tailwind الافتراضية. صنفٌ برمزٍ من naf-theme.css
// لا يعرفه — ‎max-w-dialog-default‎ أو ‎rounded-card‎ أو ‎shadow-glass‎ — لا يُعدّ
// متعارضاً مع الافتراضي الذي يمرّره المكوّن، فيبقى الصنفان معاً ويغلب ما
// رتّبه Tailwind أخيراً لا ما مرّرته المنصة. وقع ذلك فعلاً: نافذة النموذج
// خرجت 512 لا 672 لأن ‎max-w-dialog-narrow‎ تُولَّد بعد ‎max-w-dialog-default‎.
//
// فالقائمة هنا هي رموز naf-theme.css خارج سلّم Tailwind، مقسومةً على مجموعاتها.
// ورمزٌ جديد من هذا النوع في الثيم يُضاف هنا في الالتزام نفسه. الألوان لا
// تحتاج: twMerge يقبل أي اسم لون.
const twMerge = extendTailwindMerge({
  extend: {
    theme: {
      // max-w-*
      container: [
        "page-narrow",
        "page-default",
        "page-wide",
        "page-reading",
        "dialog-narrow",
        "dialog-default",
        "dialog-wide",
        "workspace-columns",
        "workspace-grid",
      ],
      // w-* h-* max-h-* p-* gap-* …
      spacing: [
        "shell-header",
        "shell-rail",
        "shell-bar",
        "shell-sidebar",
        "page-aside",
        "dialog-media",
      ],
      radius: ["control", "row", "card", "panel", "frame"],
      shadow: ["active", "elevated", "glass", "rail"],
      blur: ["glass"],
      leading: ["prose"],
    },
  },
})

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}
