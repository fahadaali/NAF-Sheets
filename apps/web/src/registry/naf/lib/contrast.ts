/**
 * تباين لونين يختارهما صاحب المحتوى — CLAUDE.md §1، الاستثناء الخامس.
 *
 * الواجهة لا تحتاج هذا: رموزها مقيسةٌ في naf-theme.css مرّةً واحدة. هذا لِلَونٍ
 * يُخزَّن بيانات (hex) ويُطبَّق بـstyle على الصفحة العامة، فلا يُقاس إلا حين يُحفظ.
 * الحفظ يُرفض إن قلّ تباين نصٍّ على خلفيته عن MIN_TEXT_CONTRAST.
 */

/** الحدّ الأدنى لتباين النص — WCAG AA للنص العادي. */
export const MIN_TEXT_CONTRAST = 4.5

const HEX = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i

/** "#1c59f5" أو "1c59f5" أو "#fff" -> [r, g, b] من 0 إلى 255، أو null إن لم يكن hex. */
export function parseHex(value: string): [number, number, number] | null {
  const hex = HEX.exec(value.trim())?.[1]
  if (!hex) return null
  const digits = hex.length === 3 ? hex.replace(/./g, "$&$&") : hex
  return [0, 2, 4].map((i) => parseInt(digits.slice(i, i + 2), 16)) as [number, number, number]
}

function luminance([r, g, b]: [number, number, number]): number {
  const channel = (c: number) => {
    const v = c / 255
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4
  }
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b)
}

/** نسبة التباين بين لونين hex، من 1 إلى 21. NaN إن لم يكن أحدهما hex. */
export function contrastRatio(a: string, b: string): number {
  const x = parseHex(a)
  const y = parseHex(b)
  if (!x || !y) return Number.NaN
  const hi = Math.max(luminance(x), luminance(y))
  const lo = Math.min(luminance(x), luminance(y))
  return (hi + 0.05) / (lo + 0.05)
}

/** هل يُقرأ النص foreground على background؟ */
export function meetsTextContrast(foreground: string, background: string): boolean {
  return contrastRatio(foreground, background) >= MIN_TEXT_CONTRAST
}
