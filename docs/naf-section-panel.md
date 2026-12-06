# لوحة الأقسام — البنية الثابتة

اللوحة تُركَّب ولا يُعاد بناؤها. منصة React تستهلك `SectionPanel`، والمنصة التي تكتب HTML أو CSS خاماً تكتب البنية أدناه بالأصناف نفسها من `naf-app-shell.css`، بهذا الترتيب، ولا تزيد عليها.

القواعد ونصوصها في `naf-terms.md`، في قسمَي «مجموعات التنقّل» و«محتوى لوحة الأقسام وترتيبه».

```html
<aside id="naf-sidebar" class="naf-sidebar" aria-label="أقسام المنصة">
  <!-- ١. الرأس: الاسم وسطر الوصف. لا شعار — الشعار في الشريط. -->
  <div class="naf-sidebar-header">
    <div>
      <div class="naf-sidebar-brand-name">مستشار ناف</div>
      <div class="naf-sidebar-brand-sub">الاستشارات القانونية الذكية</div>
    </div>
  </div>

  <!-- ٢. الإجراء الرئيسي والبحث — كلاهما اختياري. -->
  <div class="naf-panel-actions">
    <button class="‹زرّ السجلّ بمقاس md وعرض كامل›">‹Plus› محادثة جديدة</button>
    <div class="naf-panel-search">
      ‹Search 16›
      <input type="search" class="‹حقل السجلّ مع ps-10›"
             aria-label="البحث في المحادثات" placeholder="البحث في المحادثات">
    </div>
  </div>

  <!-- ٣. الجسم يتمرّر: التنقّل ثم قائمة السجلّات. -->
  <div class="naf-panel-body">
    <nav class="naf-sidebar-nav">
      <!-- لوحة التحكم إن وُجدت، ثم الأقسام بلا عنوان (أربعة أو أقل) -->
      <a href="…" class="naf-nav-link is-active" aria-current="page">‹أيقونة 20›<span class="naf-nav-label">الأدوات القانونية</span></a>
      <a href="…" class="naf-nav-link">‹أيقونة 20›<span class="naf-nav-label">المواعيد النظامية</span></a>
      <!-- ثم المجموعات الأربع بترتيبها؛ الفارغة لا تُكتب -->
      <div class="naf-nav-section">النظام</div>
      <a href="…" class="naf-nav-link">‹SlidersHorizontal 20›<span class="naf-nav-label">لوحة الإدارة</span></a>
    </nav>

    <section class="naf-panel-records" aria-label="المحادثات">
      <div class="naf-nav-section">المحادثات</div>
      ‹قائمة المنصة›
    </section>
  </div>
</aside>
```

## ما لا يدخل اللوحة

- الشعار.
- زرٌّ مصمت في موضع قسم — القسم رابطٌ بـ`naf-nav-link`.
- عنوان مجموعة غير الأربع.
- المظهر وتسجيل الخروج — موضعهما قائمة الحساب في الترويسة.
- أكثر من قائمة سجلّات واحدة.
- مقاسٌ أو حشوٌ أو انحناءٌ يُكتب في المنصة — كلّها في `naf-app-shell.css`.

## التحقّق

قارن لقطة اللوحة في المنصة بمعاينة السجلّ `/shell` في الوضعين وعلى عرض 375. والفرق المقبول هو المحتوى وحده، أي الأسماء والأيقونات والعدد. أمّا الترتيب والمقاسات والمسافات فلا تختلف.
