"use client"

import * as React from "react"
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight } from "lucide-react"

import { cn } from "@/registry/naf/lib/utils"
import { formatDate, formatDateTime, formatMonth } from "@/registry/naf/lib/format"
import { Button } from "@/registry/naf/ui/button"
import { Input } from "@/registry/naf/ui/input"
import { Popover, PopoverContent, PopoverTrigger } from "@/registry/naf/ui/popover"

// منتقي التاريخ: شبكة تقويم ميلادية بثلاثة أوضاع (أيام ← أشهر ← سنوات)،
// وثلاثة منتقيات فوقها:
//   DatePicker      يومٌ واحد، والفراغ قيمةٌ مقصودة يعود إليها «مسح»
//   DateRangePicker من/إلى، باختصارات «الفترة المعروضة» (naf-terms.md)
//   DateTimePicker  يومٌ ووقت بنظام 24 ساعة، منبثقاً أو داخل الصفحة
//
// القيم نصوص لا Date: ‎"YYYY-MM-DD"‎ و ‎"YYYY-MM-DDTHH:mm"‎ — فلا تنزلق
// ساعةٌ بين المناطق الزمنية. و«اليوم» بتوقيت الرياض.
//
// عرض القيمة من naf-format حصراً، معزولاً بـ<bdi>. وأسماء الأيام والأشهر
// في الشبكة تسمياتُ واجهة مسجّلة في naf-terms.md «منتقي التاريخ»، لا صيغةٌ
// لعرض تاريخ.
//
// السهمان مختاران بمظهرهما في RTL («السابق» ChevronRight)، ويقلبهما
// naf-theme.css في LTR — naf-icons.md «أيّ اتجاه يحمل الرسم الطبيعي».

const WEEKDAYS = ["أحد", "إثن", "ثلا", "أرب", "خمي", "جمع", "سبت"]
const MONTHS = [
  "يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو",
  "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر",
]

const pad = (n: number) => String(n).padStart(2, "0")
const ymd = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
function parseYmd(s: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}/.test(s)) return null
  return new Date(Number(s.slice(0, 4)), Number(s.slice(5, 7)) - 1, Number(s.slice(8, 10)))
}

/** اليوم بتقويم الرياض: ‎"YYYY-MM-DD"‎. */
export function riyadhToday(now: Date = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Riyadh",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now)
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? ""
  return `${get("year")}-${get("month")}-${get("day")}`
}

/** يحوّل الأرقام العربية والفارسية إلى غربية. */
export function toLatinDigits(s: string): string {
  return (s || "").replace(/[٠-٩۰-۹]/g, (d) => {
    const c = d.charCodeAt(0)
    return String(c - (c >= 0x06f0 ? 0x06f0 : 0x0660))
  })
}

/** يقرأ وقتاً مكتوباً («14:30» أو «1430» أو «14») ويعيده ‎"HH:mm"‎، أو null. */
export function parseTime24(input: string): string | null {
  const s = toLatinDigits(input).trim().replace(/[.٫،,]/g, ":")
  let h: number
  let m: number
  let match = /^(\d{1,2}):(\d{1,2})$/.exec(s)
  if (match) {
    h = Number(match[1])
    m = Number(match[2])
  } else if ((match = /^(\d{3,4})$/.exec(s))) {
    const digits = match[1] ?? ""
    h = Number(digits.slice(0, -2))
    m = Number(digits.slice(-2))
  } else if ((match = /^(\d{1,2})$/.exec(s))) {
    h = Number(match[1])
    m = 0
  } else {
    return null
  }
  if (h > 23 || m > 59) return null
  return `${pad(h)}:${pad(m)}`
}

const cellBase = cn(
  "rounded-sm text-sm text-foreground transition-colors",
  "hover:bg-accent hover:text-accent-foreground",
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
  "focus-visible:ring-offset-2 focus-visible:ring-offset-background"
)
const cellSelected = "bg-primary text-primary-foreground hover:bg-primary/90 hover:text-primary-foreground"

// ===== الشبكة =====

export interface CalendarProps {
  /** الشهر المعروض: أي يومٍ فيه. */
  month: Date
  onMonthChange: (month: Date) => void
  /** بداية المختار (أو اليوم الواحد). */
  start: string
  /** نهاية النطاق، أو "" لليوم الواحد. */
  end?: string
  onPick: (value: string) => void
  className?: string
}

export function Calendar({ month, onMonthChange, start, end = "", onPick, className }: CalendarProps) {
  const [mode, setMode] = React.useState<"days" | "months" | "years">("days")
  const y = month.getFullYear()
  const m = month.getMonth()
  const today = riyadhToday()
  const decade = Math.floor(y / 12) * 12

  const step = (dir: 1 | -1) =>
    onMonthChange(
      mode === "days"
        ? new Date(y, m + dir, 1)
        : mode === "months"
          ? new Date(y + dir, m, 1)
          : new Date(y + 12 * dir, m, 1)
    )

  const title =
    mode === "days" ? (
      <bdi>{formatMonth(month)}</bdi>
    ) : mode === "months" ? (
      <bdi>{y}</bdi>
    ) : (
      <bdi>
        {decade} – {decade + 11}
      </bdi>
    )

  const cells: { value?: string; day?: number }[] = []
  for (let i = 0; i < new Date(y, m, 1).getDay(); i++) cells.push({})
  const daysIn = new Date(y, m + 1, 0).getDate()
  for (let d = 1; d <= daysIn; d++) cells.push({ value: ymd(new Date(y, m, d)), day: d })

  return (
    <div className={cn("w-64 max-w-full", className)}>
      <div className="mb-2 flex items-center justify-between gap-2">
        <Button type="button" variant="outline" size="icon-sm" onClick={() => step(-1)} aria-label="السابق">
          <ChevronRight aria-hidden="true" />
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="font-semibold"
          onClick={() => setMode((v) => (v === "days" ? "months" : "years"))}
        >
          {title}
        </Button>
        <Button type="button" variant="outline" size="icon-sm" onClick={() => step(1)} aria-label="التالي">
          <ChevronLeft aria-hidden="true" />
        </Button>
      </div>

      {mode === "days" && (
        <>
          <div className="grid grid-cols-7 gap-0.5" aria-hidden="true">
            {WEEKDAYS.map((w) => (
              <span key={w} className="py-1 text-center text-xs font-semibold text-muted-foreground">
                {w}
              </span>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-0.5">
            {cells.map((c, i) => {
              if (!c.value) return <span key={i} />
              const selected = c.value === start || c.value === end
              const inRange = Boolean(start && end && c.value > start && c.value < end)
              const isToday = c.value === today
              return (
                <button
                  key={i}
                  type="button"
                  aria-pressed={selected}
                  aria-label={formatDate(parseYmd(c.value) as Date)}
                  aria-current={isToday ? "date" : undefined}
                  onClick={() => onPick(c.value as string)}
                  className={cn(
                    cellBase,
                    "aspect-square tabular-nums",
                    inRange && "rounded-none bg-primary-soft text-primary-strong",
                    isToday && !selected && "border border-primary",
                    selected && cellSelected
                  )}
                >
                  <bdi>{c.day}</bdi>
                </button>
              )
            })}
          </div>
        </>
      )}

      {mode === "months" && (
        <div className="grid grid-cols-3 gap-2 pt-2">
          {MONTHS.map((name, i) => (
            <button
              key={name}
              type="button"
              aria-pressed={i === m}
              onClick={() => {
                onMonthChange(new Date(y, i, 1))
                setMode("days")
              }}
              className={cn(cellBase, "py-3", i === m && cellSelected)}
            >
              {name}
            </button>
          ))}
        </div>
      )}

      {mode === "years" && (
        <div className="grid grid-cols-3 gap-2 pt-2">
          {Array.from({ length: 12 }, (_, i) => decade + i).map((yr) => (
            <button
              key={yr}
              type="button"
              aria-pressed={yr === y}
              onClick={() => {
                onMonthChange(new Date(yr, m, 1))
                setMode("months")
              }}
              className={cn(cellBase, "py-3 tabular-nums", yr === y && cellSelected)}
            >
              <bdi>{yr}</bdi>
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

// ===== المُطلِق المشترك =====

const DateTrigger = React.forwardRef<
  HTMLButtonElement,
  React.ButtonHTMLAttributes<HTMLButtonElement> & { empty: boolean }
>(({ className, empty, children, ...props }, ref) => (
  <Button ref={ref} type="button" variant="outline" className={cn("justify-start font-normal", className)} {...props}>
    <CalendarIcon aria-hidden="true" />
    <span className={cn(empty && "text-muted-foreground")}>{children}</span>
  </Button>
))
DateTrigger.displayName = "DateTrigger"

function PresetList({ items }: { items: { key: string; label: React.ReactNode; run: () => void }[] }) {
  return (
    <div className="flex flex-col gap-1">
      {items.map((p) => (
        <Button key={p.key} type="button" variant="ghost" size="sm" className="justify-start" onClick={p.run}>
          {p.label}
        </Button>
      ))}
    </div>
  )
}

// ===== يومٌ واحد =====

export interface DatePickerProps {
  /** ‎"YYYY-MM-DD"‎ أو "" */
  value: string
  onChange: (value: string) => void
  /** نصٌّ مسجّل في naf-terms.md يظهر والقيمة فارغة («بلا يوم محدّد» مثلاً). */
  placeholder: string
  id?: string
  disabled?: boolean
  className?: string
}

export function DatePicker({ value, onChange, placeholder, id, disabled, className }: DatePickerProps) {
  const [open, setOpen] = React.useState(false)
  const [month, setMonth] = React.useState<Date>(() => parseYmd(value) || new Date())
  const date = parseYmd(value)

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <DateTrigger id={id} disabled={disabled} empty={!date} className={className}>
          {date ? <bdi>{formatDate(date)}</bdi> : placeholder}
        </DateTrigger>
      </PopoverTrigger>
      <PopoverContent className="flex flex-col gap-3">
        <Calendar
          month={month}
          onMonthChange={setMonth}
          start={value}
          onPick={(v) => {
            onChange(v)
            setOpen(false)
          }}
        />
        {value && (
          <div className="border-t border-border pt-2">
            <PresetList
              items={[{ key: "clear", label: "مسح", run: () => { onChange(""); setOpen(false) } }]}
            />
          </div>
        )}
      </PopoverContent>
    </Popover>
  )
}

// ===== نطاق من/إلى =====

function shiftDays(value: string, days: number): string {
  const d = parseYmd(value) as Date
  return ymd(new Date(d.getFullYear(), d.getMonth(), d.getDate() + days))
}
function monthBounds(value: string, offset = 0): { from: string; to: string } {
  const d = parseYmd(value) as Date
  return {
    from: ymd(new Date(d.getFullYear(), d.getMonth() + offset, 1)),
    to: ymd(new Date(d.getFullYear(), d.getMonth() + offset + 1, 0)),
  }
}

export interface DateRangePickerProps {
  from: string
  to: string
  onChange: (from: string, to: string) => void
  /**
   * past: اختصاراتٌ نهايتها اليوم (الافتراضي). future: اختصاراتٌ بدايتها
   * اليوم، لتاريخٍ قادم. كلاهما في naf-terms.md «الفترة المعروضة».
   */
  presets?: "past" | "future"
  /** يظهر بلا نطاق. الافتراضي «كل التواريخ». */
  placeholder?: string
  id?: string
  disabled?: boolean
  className?: string
}

export function DateRangePicker({
  from,
  to,
  onChange,
  presets = "past",
  placeholder = "كل التواريخ",
  id,
  disabled,
  className,
}: DateRangePickerProps) {
  const [open, setOpen] = React.useState(false)
  const [month, setMonth] = React.useState<Date>(() => parseYmd(from) || new Date())
  const fromDate = parseYmd(from)
  const toDate = parseYmd(to)

  const set = (a: string, b: string) => {
    onChange(a, b)
    setOpen(false)
  }
  const today = riyadhToday()

  const items =
    presets === "future"
      ? [
          { key: "next-month", label: "الشهر القادم", run: () => { const r = monthBounds(today, 1); set(r.from, r.to) } },
          {
            key: "3m",
            label: <>خلال <bdi>3</bdi> أشهر</>,
            run: () => {
              const t = parseYmd(today) as Date
              set(today, shiftDays(ymd(new Date(t.getFullYear(), t.getMonth() + 3, t.getDate())), -1))
            },
          },
          { key: "month", label: "هذا الشهر", run: () => { const r = monthBounds(today); set(r.from, r.to) } },
          { key: "clear", label: "مسح", run: () => set("", "") },
        ]
      : [
          { key: "today", label: "اليوم", run: () => set(today, today) },
          { key: "7d", label: <>آخر <bdi>7</bdi> أيام</>, run: () => set(shiftDays(today, -6), today) },
          { key: "30d", label: <>آخر <bdi>30</bdi> يوماً</>, run: () => set(shiftDays(today, -29), today) },
          { key: "month", label: "هذا الشهر", run: () => { const r = monthBounds(today); set(r.from, r.to) } },
          {
            key: "12m",
            label: <>آخر <bdi>12</bdi> شهراً</>,
            run: () => {
              const t = parseYmd(today) as Date
              set(ymd(new Date(t.getFullYear(), t.getMonth() - 12, t.getDate() + 1)), today)
            },
          },
          { key: "clear", label: "مسح", run: () => set("", "") },
        ]

  // النقرة الأولى تبدأ النطاق، والثانية تُتمّه (وتبادلهما إن جاءت قبله).
  const pick = (v: string) => {
    if (!from || (from && to)) onChange(v, "")
    else {
      const [a, b] = v < from ? [v, from] : [from, v]
      set(a, b)
    }
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <DateTrigger id={id} disabled={disabled} empty={!fromDate} className={className}>
          {fromDate ? (
            <>
              <bdi>{formatDate(fromDate)}</bdi> — {toDate ? <bdi>{formatDate(toDate)}</bdi> : "…"}
            </>
          ) : (
            placeholder
          )}
        </DateTrigger>
      </PopoverTrigger>
      <PopoverContent className="flex flex-wrap gap-3">
        <div className="border-e border-border pe-3">
          <PresetList items={items} />
        </div>
        <Calendar month={month} onMonthChange={setMonth} start={from} end={to} onPick={pick} />
      </PopoverContent>
    </Popover>
  )
}

// ===== يومٌ ووقت =====

// حقل الوقت نصّاً لا type="time": ذاك لا يقبل الأرقام الهندية، ويعرض 12 ساعة
// بحسب لغة الجهاز. ما يُكتب يُحوَّل إلى الغربية وهو يُكتب، ويُعتمد متى صار
// وقتاً صحيحاً؛ وما لا يصير وقتاً يرجع عند الخروج إلى آخر وقتٍ صحيح.
function TimeInput({ id, value, onChange }: { id: string; value: string; onChange: (t: string) => void }) {
  const [text, setText] = React.useState(value)
  // تتبّع القيمة الواردة أثناء التصيير لا في useEffect: هذا ما توصي به React
  // لتعديل حالةٍ حين تتغيّر الخصائص، ويتجنّب تصييراً زائداً وتحذير
  // react-hooks/set-state-in-effect.
  const [lastValue, setLastValue] = React.useState(value)
  if (value !== lastValue) {
    setLastValue(value)
    setText(value)
  }
  return (
    <Input
      id={id}
      className="w-32 tabular-nums"
      type="text"
      inputMode="numeric"
      dir="ltr"
      autoComplete="off"
      placeholder="14:30"
      value={text}
      onChange={(e) => {
        const typed = toLatinDigits(e.target.value)
        setText(typed)
        const t = parseTime24(typed)
        if (t && /^\d{1,2}[:.]\d{2}$/.test(typed.trim())) onChange(t)
      }}
      onBlur={() => {
        const t = parseTime24(text)
        if (t) {
          setText(t)
          if (t !== value) onChange(t)
        } else {
          setText(value)
        }
      }}
    />
  )
}

export interface DateTimePickerProps {
  /** ‎"YYYY-MM-DDTHH:mm"‎ أو "" */
  value: string
  onChange: (value: string) => void
  /** داخل الصفحة بلا مُطلِق — في نافذة الجدولة مثلاً. */
  inline?: boolean
  /** نصّ المُطلِق والقيمة فارغة. الافتراضي «اختيار التاريخ والوقت». */
  placeholder?: string
  id?: string
  disabled?: boolean
  className?: string
}

export function DateTimePicker({
  value,
  onChange,
  inline = false,
  placeholder = "اختيار التاريخ والوقت",
  id,
  disabled,
  className,
}: DateTimePickerProps) {
  const datePart = value ? value.slice(0, 10) : ""
  const timePart = value ? value.slice(11, 16) : "12:00"
  const [month, setMonth] = React.useState<Date>(() => parseYmd(datePart) || new Date())
  const timeId = React.useId()

  const panel = (
    <div className="flex flex-col gap-3">
      <Calendar
        month={month}
        onMonthChange={setMonth}
        start={datePart}
        onPick={(d) => onChange(`${d}T${timePart || "12:00"}`)}
      />
      <div className="flex flex-col gap-2 border-t border-border pt-3">
        <label htmlFor={timeId} className="text-sm font-semibold text-foreground">
          الوقت
        </label>
        {/* بلا أيقونة ساعة: Clock مسجّلة لحالات الانتظار («بانتظار المراجعة»)،
            والتسمية «الوقت» تكفي. */}
        <TimeInput
          id={timeId}
          value={timePart}
          onChange={(t) => onChange(`${datePart || riyadhToday()}T${t}`)}
        />
      </div>
    </div>
  )

  if (inline) return <div className={className}>{panel}</div>

  return (
    <Popover>
      <PopoverTrigger asChild>
        <DateTrigger id={id} disabled={disabled} empty={!value} className={className}>
          {value ? <bdi>{formatDateTime(`${value}:00`)}</bdi> : placeholder}
        </DateTrigger>
      </PopoverTrigger>
      <PopoverContent>{panel}</PopoverContent>
    </Popover>
  )
}
