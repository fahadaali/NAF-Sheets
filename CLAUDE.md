# NAF UI Rules

Place at the root of every NAF repository — the five platforms and `naf-ui` itself.
These are constraints, not suggestions. Five codebases drifted apart; this file is what stops it happening again.

Registry address: `fahadaali/naf-ui`
Pin to a release: `fahadaali/naf-ui/button#v1.0.0`

---

## 0. The governing principle

**The registry precedes the platform.**

Every design decision — a colour, a term, an icon meaning, a component — is recorded in `naf-ui` *before* it is applied anywhere else. A decision applied in a platform without being registered is drift, even when the decision itself is correct.

This is what makes the work shrink instead of repeat. The first platform surfaces twenty decisions; by the fifth, nearly all of them are already settled.

When you find yourself about to decide something locally: stop, register it, then apply it.

---

## 1. The one rule

**Never write a raw design value.** No hex codes, no `rgb()`, no arbitrary pixel spacing, no font stacks, no ad-hoc radii, no inline shadows.

```jsx
// rejected
<div style={{ background: '#1B4B5A', padding: '13px' }}>
<div className="bg-[#1B4B5A] p-[13px] text-[15px]">

// correct
<div className="bg-primary p-4 rounded-md">
```

If a value you need does not exist in the token set, **stop and ask**. Adding a token is a deliberate decision made once in `naf-ui`, never per-component.

**No parallel systems.** A platform must not define its own theme, token set, colour scale or utility palette in `tailwind.config.js` or anywhere else. If you find one, it predates this system and must be replaced entirely and its definition removed. Two sources of truth in one repository is worse than no system at all.

**Five exceptions, and only these five.** Every one of them is a context that cannot read a CSS custom property, or a colour the platform does not own. Nothing else qualifies — "it was simpler" is not a context.

*Email templates.* Email clients do not support CSS custom properties, and older desktop clients do not support logical direction properties either. A template that renders inside an inbox carries literal values and physical direction properties by necessity, and so does any in-app preview of it — a preview styled from the app theme shows the author something the subscriber will never receive. Keep those values in one template file, comment why, and mirror the same values in the preview. In an RTL template that means `border-right` where the app would use `border-inline-start`; write the RTL side directly and say so in a comment. The font is the one literal family allowed there: `font-family: 'IBM Plex Sans Arabic', Tahoma, Arial, sans-serif` — the reader who has the family installed sees it, everyone else falls back, and no remote font is loaded into a message. The literals mirror the light values of the semantic tokens and change when they do — a template left on an old palette sends subscribers a brand the platform no longer shows. Radii mirror the scale too: `10px` for a control, `20px` for a card, and `9999px` for a pill, since an email client does not evaluate `calc()`. Everything else in the same repository still obeys the rule.

*External brand colours.* Platform marks — LinkedIn, X, Instagram, YouTube, Facebook, TikTok, Snapchat, Threads, Google — are identities owned by other parties. Recolouring them to fit our theme makes them unrecognisable, which defeats the icon. They are registered as `--brand-*` tokens in `naf-theme.css`; consume those. Never type the hex, and never use a `--brand-*` token for anything but that platform's own mark.

*Print and PDF documents.* A document generated into its own window — `document.write`, a print stylesheet, a server-rendered PDF — does not inherit the app's stylesheet and cannot resolve `var(--…)`. It also must stay light regardless of the reader's theme: a dark-themed invoice wastes toner and a dark-themed pleading is not filed. Keep those values in the one function that builds the document, comment why, and never let them leak back into the interface. Substituting tokens there does not degrade the output — it breaks the export. Those literals mirror the light values of semantic tokens, and a document's accent — a header rule, a table head — mirrors `--primary`: never `--emphasis`, which is one improving indicator per screen, and never a `--mark-*` colour. The family is the email one, for the same reason: `font-family: 'IBM Plex Sans Arabic', Tahoma, Arial, sans-serif` — never a serif chosen for the page, and never a family an administrator types into a setting, either of which would be a second family in the system. A Word file the platform exports is a generated document too and takes the same family. Code inside an email, a print document or an exported file takes the registered mono family as a literal, `'IBM Plex Mono', Consolas, monospace` — the same fallback logic as the body family, and never another mono face.

One registered case departs from the palette and the family, by the owner's decision: the client reports that `naf-rebort` generates — the project-story deck and the one-page legal work report. They carry the reports' own identity: the Thmanyah families, embedded in the document, and the report palette (navy, sand, sage, clay on paper), with their own size scale for the slide and the A4 page, and two-digit slide and section numbers («01», «02») in the deck. It is allowed in those two generators and nowhere else: the palette, the families and the scale are defined once, in one file the two share, and never reach the interface, an email, a Word export or any other platform. The email that delivers the report is an email and takes the email literals; the Word file takes the registered family. No other document may take a family or a palette of its own without registering its own case here.

*`<meta name="theme-color">`.* The tag takes a literal colour and nothing else; no browser resolves `var()` inside it. Mirror `--background` for both modes and update the two literals whenever the theme changes. This is the only place in an app shell where a background colour is written by hand.

*A colour chosen by the content's owner.* The owner of a public form in `NAF-Forms` picks its colours, and that choice is data — stored with the form, applied with `style` — not a design value the platform decides. It is allowed on the public pages that render that form (the page the respondent fills and its certificate) and nowhere else: never in the shell, never in the editor's own chrome. A preview of it inside the editor mirrors it, as an email preview mirrors its template. Saving is refused when a text colour falls below 4.5:1 on the background it sits on, measured with `contrastRatio` from `naf-contrast`; an owner who picks no colour gets the tokens. The page is light whatever the reader's mode (`.naf-light`), so contrast is measured in one mode. The newsletter in `naf-marketing` is the second registered case, under the same terms. Its author picks the colours of the newsletter and of its blocks, and that choice is data, stored with the issue. It is allowed in the email that is sent and on the public archive page of that issue, and nowhere else: never in the shell, never in the editor's own chrome, whose preview mirrors it. Saving is refused when a text colour falls below 4.5:1 on the background it sits on, measured with `contrastRatio`; an author who picks no colour gets the email literals that mirror the tokens; the archive page is `.naf-light`. No other platform may store a colour as data without registering its own case here.

---

## 2. RTL is the default

All five platforms serve Arabic first. Physical direction properties will break every layout.

| Never | Always |
|---|---|
| `ml-*` `mr-*` | `ms-*` `me-*` |
| `pl-*` `pr-*` | `ps-*` `pe-*` |
| `left-*` `right-*` | `start-*` `end-*` |
| `text-left` `text-right` | `text-start` `text-end` |
| `border-l` `border-r` | `border-s` `border-e` |
| `rounded-l-*` `rounded-r-*` | `rounded-s-*` `rounded-e-*` |
| `float-left` `float-right` | `float-start` `float-end` |

In plain CSS use `margin-inline-start`, `padding-inline-end`, `inset-inline-start`, `border-inline-start`.

**Mixed-direction content.** Any string mixing Arabic with digits, Latin words, phone numbers, IBANs, currency, dates, case numbers or filenames must be isolated, or Arabic reorders it:

```jsx
<span>المبلغ <bdi>12,400.00</bdi> ريال</span>
<span>الملف <bdi>report.pdf</bdi> جاهز</span>
<span>قضية رقم <bdi>2291/ت/1447</bdi></span>
```

Case numbers and reference numbers containing slashes are the highest-risk case. Verify them visually in the browser, not only in code.

---

## 3. Icons

**Library: Lucide, exclusively.** Never import an icon from any other library. Never inline an SVG that duplicates an existing Lucide icon.

**Emoji are banned in user interfaces, without exception.** Not as icons, not as decoration, not in buttons, labels, empty states or alerts.

The reasons are technical, not aesthetic:
- They render differently on every operating system — the client sees a different interface than you do
- They do not inherit text colour or weight, so they escape the theme in both modes
- Screen readers announce them by unintended names
- Directional emoji do not mirror in RTL

**One exception, and it is narrow: third-party messaging surfaces.** Telegram, WhatsApp, SMS, Basecamp message boards and email bodies cannot render an SVG inline, so Lucide is not available there and the ban would leave those messages with no visual structure at all. Emoji are permitted in message bodies sent through such a channel — and nowhere else. Not in the web interface, not in a page the platform itself renders, not in a PDF it generates.

The technical reasons for the ban still hold on those surfaces; they are simply unavoidable there. So keep the set small and conventional, never carry meaning by emoji alone, and make sure the sentence reads correctly with every emoji stripped out. A message that becomes ambiguous without its icons is written wrong.

The set is five, and only these five, each with one meaning: `✅` succeeded, `❌` failed, `⚠️` warning or partial success, `❓` a question to the reader, `💡` a tip. One per message, at the start of its first line. No emoji in front of a data line — «الإجمالي:» already says what the line is, and a `💰` before it is decoration that escapes the theme. The table is in `naf-icons.md` under «أسطح الرسائل».

One named message departs from that set, by the owner's decision: the WhatsApp message that delivers a legal work report from `naf-rebort` to the client. It carries four emoji, each in front of one data line and nowhere else — `📄` the report title, `📅` the day and date, `⚖️` the case number, `🔗` the report link — registered with the message in `naf-terms.md` under «تقارير الأعمال القانونية». Every line still reads whole without its emoji, the four never reach the screen or the document, and they license nothing in any other message: a new one is a new decision, registered the same way.

**One named exception inside an interface, and it is the only one: `👋` in the home greeting of `naf-id`.** It was chosen deliberately over `HandHeart` — an aesthetic call, made with the technical costs above in view, not in ignorance of them. It is registered in `naf-icons.md` with its limits, and those limits are the point: one screen, no skin-tone modifier, no meaning carried, end of the line rather than the start. It does not license a second emoji anywhere. A new one is a new decision, registered the same way, with its own written limits — and the burden is on the case for it, not against the ban.

**Meaning comes from `naf-icons.md`.** One meaning, one icon, across all five platforms. Never pick an icon for a concept already mapped there.

When you meet an emoji or a concept whose meaning is not in the map: do not invent a match, and do not use the nearest icon by shape. Show the surrounding context, ask for the decision, then add the approved mapping to `naf-icons.md` in the registry **before** applying it.

**Mirroring.** Mirror: arrows, chevrons, back, forward, send, reply, indent.
Do not mirror: logos, brand marks, clocks, checkmarks, search, user, media play, photographs.

**Version pinning.** `lucide-react` is pinned to an exact version — no `^`, no `~` — in two places: `package.json` and `registry.json`. Lucide renames icons between major versions, keeps the old name as a deprecated alias, then removes it. An open range means an icon disappears at build time with no warning.

A page the server renders without React takes its icons from `lucide-static`, pinned to the same exact version as `lucide-react`, by name — never an SVG copied by hand, which escapes `/verify-icons` and the version pin alike.

The version appears in two files. Changing one without the other makes the preview page show one version while platforms run another, which destroys the preview's value as a reference.

**Major upgrades are a four-step procedure, never a single-repo change:**
1. Run `/verify-icons` on all six repositories before raising any number
2. Review the reported missing and deprecated names with their proposed replacements
3. Approve the table, apply in `naf-ui` first, then the platforms
4. Raise the pin in all six together

Never upgrade in one repository alone. Six repositories on two different icon vocabularies is precisely the drift this file exists to prevent.

---

## 4. Components

- **Never rebuild what exists in the registry.** Check `naf-ui` first, every time.
- A new shared component is a decision. If a screen needs something new, ask before adding it.
- **The shell is assembled, never rebuilt.** The section panel is `SectionPanel` — the platform passes its name, primary action, search, sections, groups and one record list, and the component owns the order and every dimension. The header is `AppHeader` with `AccountMenu`; the rail is `Rail`. Never compose the panel from `Sidebar` and `SidebarNav` in a platform, never put the logo in it, never draw a section as a button. A platform without React writes the structure in `docs/naf-section-panel.md` with the same classes. Wrapping the old panel in the new container is not a migration: every value can be a token and the screen still be the old design.
- Components accept `className` and forward refs. They never hardcode outer margins — spacing belongs to the parent.
- Every interactive element needs a visible `:focus-visible` state. Do not remove it with `outline-none` without an equally visible replacement.
- The focus ring is one ring everywhere: `outline: var(--focus-ring-width) solid var(--ring); outline-offset: var(--focus-ring-offset);` in plain CSS, `ring-2 ring-ring ring-offset-2` in Tailwind. Never draw it as a hand-written `box-shadow`.
- Spacing is the `--space-*` scale (4 to 48 in steps of 4, then 64) — `p-4` in Tailwind, `var(--space-4)` in plain CSS. A value between two steps goes to the nearest, a tie to the larger: 6 → 8, 10 → 12, 14 → 16, 3 → 4. Only 1px and 2px stay as they are: they adjust an edge, they are not spacing. A fixed component dimension — an editor's minimum height, a board column, a chart track — takes no token: it is a multiple of `--spacing`, `h-70` in Tailwind and `calc(var(--spacing) * 70)` in plain CSS, rounded to a multiple of 4. A width that has a registered meaning — a page, a dialog, a side column — takes its token instead.
- Three control heights only: `sm`, `md`, `lg`. `md` is the default. No other height exists.
- Three dialog widths only: `max-w-dialog-narrow` (512, the default — a confirmation or a short form), `max-w-dialog-default` (672, a form dialog), `max-w-dialog-wide` (896, reading a document or a source, or a form with a live preview of what it creates beside it). In plain CSS `--dialog-narrow`, `--dialog-default`, `--dialog-wide`. No height is written: the dialog stops at `--space-4` from the screen edges and scrolls inside. The one height is for media inside a dialog — an image or a video seen whole, not scrolled: `max-h-dialog-media` (`--dialog-media`), the screen less the dialog's edges, padding and title row. Never `vh`.
- A layout inside a screen that turns into columns responds to the workspace, not the viewport: `.naf-content` is the container `naf-workspace`, with two widths: `--workspace-grid` (640) for short cards — metrics, sources, options — and `--workspace-columns` (896) for long text panes side by side — review, comparison. `@workspace-grid:` and `@workspace-columns:` in Tailwind, `@container naf-workspace (width >= 40rem)` and `(width >= 56rem)` in plain CSS, written as numbers for the same reason as `@media`. The viewport breakpoint stays 900 and belongs to the shell. One case takes the viewport breakpoint instead: a layout inside a dialog. The dialog is portalled outside `.naf-content`, so the container query never matches there, and the dialog's width follows the viewport anyway — so inside a dialog, columns open at the shell breakpoint: `shell:` in Tailwind (`--breakpoint-shell`, 900 — never `min-[900px]:`), `@media (width >= 900px)` in plain CSS with a comment pointing to `naf-app-shell.css`.
- Five radii for surfaces, each with its place: `rounded-sm` controls, `rounded-md` list rows, `rounded-lg` cards and dialogs, `rounded-xl` the section panel and the platform rail, `rounded-2xl` the workspace. A sixth, `rounded-full`, is for shapes that are circles or pills by nature — a badge, an avatar, a progress track, a radio — and never for a card, a row or a button. A radius grows with the surface; an inner element never curves wider than its container. In plain CSS use `--radius-control`, `--radius-row`, `--radius-card`, `--radius-panel`, `--radius-frame`, and `--radius-full` for a pill — a shape whose width can grow, such as a count that widens for two digits. A circle of fixed width and height stays `50%`, as the shell draws it; a pill at `50%` turns into an ellipse. Never `999px`.

---

## 5. Typography

- One family. Never import another font anywhere — the one registered case is the `naf-rebort` client reports under §1, and it stays inside them.
- Weights 400, 500, 600, 700 only.
- Sizes from the scale. Never `text-[15px]`. The scale is registered as `--text-xs` through `--text-5xl` in `naf-theme.css`, so a platform writing plain CSS consumes the same steps as a platform writing Tailwind. Setting a size by hand is how seventeen sizes appear in one stylesheet.
- **Do not reduce line heights.** The scale is deliberately taller than a Latin-only scale because Arabic needs vertical room for ascenders, descenders and diacritics.
- Long-form body copy gets a capped measure — `max-w-page-reading` (`--page-reading`, `.naf-page--reading` in plain CSS) — and `leading-prose` (`--leading-prose` in plain CSS) — one step taller than the body's 1.8, for running text read for minutes: a statute article, an article, a chat reply. Never on a heading, a row or a control.

---

## 6. Colour

Semantic tokens for interface, palette steps for decoration only:

```
bg-background  bg-card  bg-muted
text-foreground  text-muted-foreground
border-border
bg-primary  text-primary-foreground  hover:bg-primary/90
```

- Emphasis is `--emphasis` (mint, from the mark), never `--accent` — `accent` is the neutral hover and selected-row surface components already use. It is not decoration either: a track is `--muted` (as in `Progress`), a counter or order circle is `--muted` with `--muted-foreground`, and a tinted value chip is `--primary-soft` with `--primary-strong`. Emphasis is for one thing per screen: an improving indicator — which may be a fall, where lower is better — or a new marker. More than one emphasis element visible at once means one is wrong.
- Never communicate meaning by colour alone — pair status colours with an icon and a label.
- Light and dark must both work. Test both.

**Our own mark.** The navy, mint and taupe of the NAF mark are registered as `--mark-navy`, `--mark-mint` and `--mark-taupe`, taken from the logo files themselves rather than sampled by eye. They exist to render the mark and nothing else. An interface element takes a semantic token — a heading is `text-foreground`, never `text-mark-navy`, however well the navy happens to suit it. The rule is the same one that governs `--brand-*`: an identity colour is not a palette.

**Status text on soft backgrounds.** A status colour token on its own `--*-soft` background reaches only 3.7–3.8:1 — below AA for badge-sized text. Use `--success-strong`, `--warning-strong`, `--destructive-strong`, `--info-strong` and `--primary-strong` for the text and icon in that pairing; they are the same hue at a lightness measured to clear 4.5:1 in both modes. Never darken a status colour by hand to fix contrast.

**The deep surface.** `--surface-deep` is the semantic dark surface — page backgrounds outside the card, slide covers, section dividers — with `--surface-deep-foreground` for text on it and `--surface-deep-muted` for secondary text. It is not `--mark-navy`: that renders the mark and nothing else. A dark surface takes the semantic token even when the mark's navy would look identical.

**Glass is for four surfaces only.** The section panel and the workspace take `--glass` with `backdrop-filter: var(--glass-filter)`, `--glass-sheen`, `--glass-border` and `--shadow-glass`; dialogs take `--glass-dialog`, which keeps an opacity floor because a dialog sits over the overlay, not over the backdrop. The fourth is the platform switch layer (`PlatformSwitch`): `--glass` with `--glass-filter` and `--glass-sheen` over the whole open screen, so the reader sees the platform they are leaving behind the icons rather than a new background — the owner's decision. Its icons sit on `--card` chips, never on the glass itself. Nothing else is glass — not a button, not a badge, not a card inside the workspace (that is `--card` or `--surface-inset`). Never write a translucent `rgba` background to get a glass look: `--glass` turns opaque by itself for a reader who asked for reduced transparency and for a browser without blur, and a hand-written one does not. Text on glass is measured on the composite over the strongest backdrop field, not on the colour alone — which is why secondary text inside a glass surface takes `--glass-muted-foreground` (the shell and the `glass-text` utility apply it).

**The backdrop is what makes glass visible.** Glass over a flat background reads as an opaque surface. Behind the shell, three soft colour fields drift slowly (`--background-glow`, drawn by `naf-theme.css` on `body::before`). The reader chooses the glass level (`data-glass`), the palette (`data-backdrop`) and whether it moves (`data-backdrop-motion`) under the appearance settings in `naf-id`; the choice lives in the account and applies on every platform through `naf-appearance`. The settings exist in one place only: the general settings of the hub in `naf-id`. A platform never renders `AppearanceSettings`, never offers its own glass or backdrop control, and never keeps a local override — it applies what the account says and nothing else. A platform never sets these attributes from its own preference, never adds a palette, and never draws its own backdrop. Reduced motion stops the drift and reduced transparency makes every level opaque, whatever the account says.

**The rail is the deep surface.** `--rail` and its family are names for `--surface-deep` in the platform rail; they add no colour. The rail stays the darkest thing on screen in both modes.

**Elevated cards.** A card floating on `--surface-deep` needs more depth than the ordinary shadow scale carries. Use `--shadow-elevated`; do not write an `rgba` shadow to get there.

**Soft state backgrounds.** `--primary-soft`, `--destructive-soft`, `--success-soft`, `--warning-soft`, `--info-soft` and `--secondary-soft` are derived from their base token by `color-mix` into the card surface, so they follow both modes from a single definition. Use them for status badges and quiet alerts. Never define your own soft value — a hand-picked tint is the exact drift that survives a palette change and then clashes with it.

**Selection and highlight are two states, not one colour.** Selection is what the pointer is over right now and it goes when the hand lifts; a highlight is a mark the reader leaves behind. Use `--selection` with `--selection-foreground` for `::selection`, and `--highlight` with `--highlight-foreground` for a saved mark. Never reach for a `--*-soft` token for either: a platform that set selection to `--primary-soft` found it was also the user-bubble background, so readers selected their own text and saw nothing — colour drawn on the same colour.

Both are opaque, and that is deliberate. A translucent selection composites differently over a card, a tinted bubble and a yellow highlight, so its text contrast cannot be guaranteed in all three; an opaque one covers what it sits on, stays legible everywhere, and the highlight reappears the moment the selection clears. Their hues are held apart — highlighter yellow against selection blue — because the difference between them cannot be carried by lightness alone. One exception, and only one: an editor whose own text is transparent over a layer that colours it takes `--selection-overlay`, derived from `--selection`, because an opaque selection there hides the only text the reader can see.

**Appearance follows the reader, and the reader may override it.** Both modes must work, and a platform that offers a switch uses the registered one: three states — system, light, dark — with system as the default, and `.dark` toggled on the root element. The switch has one fixed place: «المظهر» inside the account menu, present in every platform and in the hub. The choice is stored once, in the account in `naf-id`, with the glass and backdrop settings: changed in any platform, it applies to all of them and to the hub. A platform passes the account value to `AccountMenu` (`theme`, `onThemeChange`), applies the record with `applyAppearance`, and re-reads the account when the reader returns to the page. It never keeps its own copy of the choice. One exception: the switch on the `naf-id` sign-in screen, where there is no account yet, keeps the choice in the browser only; once the reader signs in, the account value wins. Two states is a trap: a reader whose system is light and who picked light has no way back to "follow the system" when it changes. The terms are in `naf-terms.md` and the icons in `naf-icons.md`; the component is `naf-theme-toggle`.

**Print stays light.** A generated document keeps the light values whatever the reader's mode is — see the print and PDF exception above. A page printed from inside the app with `window.print()` puts `.naf-light` on its root instead: the tokens below it take their light values on screen and on paper, the `dark:` variant does not fire under it, and no literal value is written.

**No undocumented status.** Every status shown to a user must exist in `naf-terms.md` with a registered colour token and a registered icon. A status that appears in one screen without passing through the registry — however reasonable it looks — is the first step back to five different systems.

---

## 7. Copy

All user-facing text comes from `naf-terms.md` in the registry. Never invent a label.

- Buttons use the verbal noun: حفظ not احفظ
- Errors state what happened and what to do. They do not apologise.
- Empty states invite action. Never "لا توجد بيانات".
- Success messages name the action: تم الحفظ, تم الإرسال.
- The button that says نشر produces تم النشر, not تم الحفظ.

If a term is missing, add it to `naf-ui` first. Do not coin one locally.

---

## 8. Numbers, dates, money

Use the shared formatting library. Never format inline.

A platform with no build step cannot import `naf-format`. It mirrors the function it needs: a copy of the registry function, unchanged — the same names, the same steps, Asia/Riyadh — never a formatter of its own. Each mirrored file opens with a comment naming the function, `naf-format` and the registry version it was copied from, and the mirror is refreshed whenever the platform raises its pin. A mirror that drifts from the registry, or a helper written locally in its place, is drift — the same reason a page rendered without React takes `lucide-static` rather than a hand-copied SVG.

- Western digits always
- Currency in interfaces: the official Saudi Riyal symbol `U+20C1`, rendered by `Money` from `naf-currency`. An amount input takes the same symbol inside the field, from `RiyalSymbol`, and its label says «المبلغ», never «بالريال». Never the private-use `U+E900`, never the old `﷼` (U+FDFC), never typed into a string by hand.
- Currency in print, PDF and messaging surfaces (the channels §3 lists): `12,400.00 ر.س`, from `formatSar` in `naf-format`. Those surfaces may be opened by software that does not load the symbol font, and an empty box is worse than an abbreviation. The same fallback appears automatically in the interface if the font fails to load.
- Foreign currencies other than the dollar: the ISO code after the amount, `12.40 EUR`, from `formatCurrency`. The dollar keeps `formatUsd`.
- The symbol's height matches the height of the digits beside it, its clear space is a third of that height, and its direction follows the text. All three come from `naf-currency` — do not restyle it locally.
- The symbol font is pinned exactly, like Lucide. The height correction factor in `naf-currency.css` is measured against a specific release — ink height 62 against 73 for a digit in `@emran-alhaddad/saudi-riyal-font@1.1.0`. **Upgrading the package requires re-measuring and updating the factor. Never raise the pin without it.**
- A count before its noun goes through `formatCount` with the noun's forms from `COUNT_FORMS` — Arabic changes the noun with the number (يومان، 3 أيام، 11 يوماً), so one fixed form after `‹N›` is wrong for most numbers. Where the phrase cannot stand in the nominative, the count stands alone: «‹الجمع›: ‹N›». A stat tile that shows the number large and its noun beneath it takes the noun alone from `formatCountNoun`, with the same forms («14» over «يوماً»), never a local plural picker. A fractional value — a duration of 1.5 seconds — also stands alone, through `formatDecimal`; `formatCount` rounds to a whole number and would change the value.
- Time: 24-hour, and every date and time in Asia/Riyadh wherever the code runs — a Worker runs in UTC and a browser in the reader's zone, and either one moves a late-evening record to the wrong day. `naf-format` does the conversion; a platform that needs another zone calls `setTimeZone` once at start-up
- A duration read as a phrase goes through `formatDuration` («3 دقائق وثانيتان»); a counter that ticks in front of the reader goes through `formatClock` (`12:05`), isolated, with tabular numerals. Time elapsed since a recent event — «آخر مزامنة» — goes through `formatRelativeTime` («الآن», «قبل دقيقتين»), which returns an absolute date after a week. Coordinates go through `formatCoordinates`.
- Judicial dates — hearings, deadlines, statutory periods — show Gregorian followed by Hijri in parentheses. Invoices and internal timestamps stay Gregorian.
- Every number, date and amount wrapped in a direction-isolating element
- Table numerals tabular so columns align

---

## 9. Publishing and versioning

**A GitHub registry reads from the repository's default branch.** Work done on a feature branch is not published, no matter how complete it is. Nothing is live until it is merged into `main`.

**The version tag is a contract.** Once a release has been consumed by even one platform, its content is frozen. Any change after that requires a new version number. Re-tagging a consumed version gives two platforms different content under the same name — a silent failure, and the worst kind.

**Releases are automatic. Never create a tag by hand, and never move one.**

Merging into `main` runs the release workflow. It reads the commit subjects since the last tag, derives the number, creates the tag, publishes the release and regenerates `CHANGELOG.md`. A hand-made tag competes with it and breaks the contract above.

**Intent is written in the commit message.** That is the only place the version number comes from:

| Commit subject | Result |
|---|---|
| `fix: …` | patch — 1.2.3 → 1.2.4 |
| `feat: …` | minor — 1.2.3 → 1.3.0 |
| `feat!: …` or `BREAKING CHANGE:` in the body | major — 1.2.3 → 2.0.0 |
| `docs:` `refactor:` `chore:` `test:` `ci:` `style:` `build:` | nothing is released |

Use `.gitmessage` as the template — `git config commit.template .gitmessage` once per clone. Types outside the table are correct and expected; they simply do not trigger a release.

**The workflow refuses to publish a broken registry.** It runs `shadcn registry validate` and rebuilds `public/r` before anything else, and fails if the built output does not match `registry.json`. A release is never cut from a registry that does not validate.

**The same workflow ships to the platforms.** They have no `registry.json`, so the two registry steps are skipped there and only version derivation and changelog generation run. A platform release is cut from commit subjects exactly as the registry's is.

**Nothing is released when nothing warrants it.** A merge carrying only docs or refactors produces no tag and no release. That is the expected outcome, not a failure.

`CHANGELOG.md` is generated. Never edit it by hand — the next release overwrites the edit.

---

## 10. Definition of done

Before reporting any UI work complete:

1. Search the diff for raw values — no `#`, no `rgb(`, no arbitrary bracket values
2. Search the diff for `ml-|mr-|pl-|pr-|text-left|text-right|left-|right-` — must return nothing
3. Search the diff for emoji — must return nothing
4. Render in both `dir="rtl"` and `dir="ltr"`
5. Render in both light and dark
6. Tab through the screen — focus visible at every stop
7. Check at 375px width
8. Confirm every visible string exists in `naf-terms.md`
9. Confirm every icon exists in `naf-icons.md` with the same meaning
10. Confirm no number, date or amount is formatted inline — every one of them comes from `naf-format`
11. Confirm every amount renders through `Money` from `naf-currency`: symbol `U+20C1` (never `U+E900`, never `U+FDFC`), direction-isolated, tabular numerals, `ر.س` fallback intact
12. Compare a screenshot of the shell against the registry preview `/shell` — same order, same dimensions; only names, icons and counts may differ

**State which of these you actually verified. Never claim a check you did not run.**

---

## 11. Working style

- One platform per session. Never two repos in one task.
- **Finished platforms wait.** While one platform is being migrated, the registry keeps changing; a platform already migrated is not updated release by release. When the current migration is complete, every finished platform is brought to the latest registry release once, in a single catch-up batch, and then waits again for the next migration to finish. Open update PRs on a finished platform stay unmerged until that catch-up.
- Migrations run in reviewable batches: propose the mapping table, get approval, then apply.
- Commit per batch so any batch can be reverted alone.
- Never delete a file.
- Never edit an original asset — copy it and edit the copy.
- When something is ambiguous, ask. Do not guess, do not proceed on an assumption.
- A table full of guesses is worth less than no table. If you cannot map something honestly, mark it low confidence and say so.
- Prefer boring, obvious code. Six codebases, many maintainers.

---

## 12. This platform — NAF Sheets («ناف — أوراق العمل»)

Everything above is the registry's text, unchanged. The station's own rules — the sync,
the fixed columns, deletion, Google and Basecamp, the architecture, the working rules and
the commands — are in `docs/station-rules.md`. Read it before any change to `apps/`,
`packages/` or `migrations/`. Registry pin: `.naf-version`.
