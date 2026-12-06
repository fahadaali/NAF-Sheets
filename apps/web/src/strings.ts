// Every visible string of the web app, in Arabic, from naf-terms.md of the
// registry (fahadaali/naf-ui, pinned in .naf-version): «أوراق العمل» and the
// shared sections it points to. A string that is not there is registered
// there first.
//
// The API's own Arabic `message` (ApiError) always wins over these; the
// fallbacks below are used only when a response carries none.

/** naf-terms.md §١٢ «أسماء المنصات في التطبيق». */
export const APP_NAME = 'ناف — أوراق العمل'
export const APP_SHORT_NAME = 'أوراق العمل'

export const t = {
  appName: APP_NAME,
  shortName: APP_SHORT_NAME,
  /** Panel header line: «رأس لوحة «أوراق العمل»». */
  tagline: 'ربط جداول البيانات بأداة إدارة المشاريع',
  skipToContent: 'تخطٍّ إلى المحتوى',
  nav: {
    links: 'الملفات المربوطة',
    names: 'مطابقة الأسماء',
    members: 'المستخدمون والصلاحيات',
    settings: 'الإعدادات',
    /** Title of the record list in the panel. */
    records: 'الملفات المربوطة',
  },

  settings: {
    title: 'الإعدادات',
  },

  members: {
    title: 'المستخدمون والصلاحيات',
    description: 'العضوية تأتي من نظام الدخول الموحّد، والصلاحية تُقرّر هنا',
    listTitle: 'أعضاء المنصة',
    intro: '«مسؤول» يملك كل الصلاحيات · «مستخدم (اطّلاع)» يطّلع فقط.',
    firstSignIn: 'يظهر الشخص هنا بعد أول دخول له إلى المنصة، بصلاحية «مستخدم (اطّلاع)». إن لم تجده فاطلب منه الدخول مرة واحدة أولاً، ثم اختر «تحديث».',
    loading: 'جارٍ تحميل الأعضاء',
    refresh: 'تحديث',
    columns: { member: 'العضو', email: 'البريد الإلكتروني', role: 'الصلاحية', status: 'الحالة', lastSeen: 'آخر دخول' },
    roles: { admin: 'مسؤول', editor: 'محرّر', viewer: 'مستخدم (اطّلاع)' } as Record<string, string>,
    roleLabel: (member: string) => `دور ${member}`,
    saveRole: 'حفظ',
    status: { active: 'نشط', suspended: 'معطّل' },
    revoke: 'سحب الوصول',
    grant: 'منح الوصول',
    /** «سحب الوصول» dialog (naf-terms.md §٤ «التأكيدات»). */
    revokeTitle: 'سحب الوصول',
    revokeBody: (name: string) => `يسري سحب وصول «${name}» في طلبه التالي، وبياناتُه تبقى.`,
    revokeYes: 'سحب',
    savedRole: (role: string) => `تم تغيير الصلاحية إلى «${role}»`,
    revoked: 'تم سحب الوصول',
    granted: 'تم منح الوصول',
    /** naf-terms.md §١٠ «رسائل الصلاحية»: what was done first, then what did not reach the hub. */
    reportFailed: {
      revoke: 'سُحب الوصول في هذه المنصة، ولم يبلغ السحبُ المركزَ. أعد المحاولة',
      grant: 'مُنح الوصول في هذه المنصة، ولم يبلغ المنحُ المركزَ. أعد المحاولة',
      role: 'تغيّرت الصلاحية في هذه المنصة، ولم يبلغ التغيّرُ المركزَ. أعد المحاولة',
    },
    reportSkipped: 'التغيير ساري في المنصة، ولم يُبلَّغ المركز لأن العضو بلا بريد إلكتروني.',
    you: 'أنت',
    selfHint: 'لا يمكنك تغيير صلاحيتك أو سحب وصولك بنفسك. اطلب ذلك من مسؤول آخر للمنصة.',
    lastAdminHint: 'لا بد من مسؤول واحد على الأقل',
    never: 'لم يدخل بعد',
    empty: 'لا أعضاء بعد. يظهر العضو هنا بعد أول دخول له.',
    unnamed: 'مستخدم',
  },

  adminOnly: {
    title: 'لا تملك صلاحية الوصول لهذه الصفحة',
    loading: 'جارٍ التحقق من صلاحيتك',
  },
  /** naf-terms.md §١٠ «منع الدخول إلى منصة». */
  denied: {
    title: 'تعذّر الدخول',
    reasons: {
      inactive: 'عضويتك في هذه المنصة معطّلة. راجع مسؤول المنصة.',
      not_member: 'لا تملك صلاحية الوصول لهذه المنصة',
      bad_state: 'انتهت جلسة دخولك. سجّل الدخول من جديد',
      auth_failed: 'تعذّر التحقق من دخولك. أعد المحاولة.',
    } as Record<string, string>,
    home: 'كل المنصات',
  },

  notFound: {
    title: 'الصفحة غير موجودة',
    body: 'الرابط الذي فتحته لا يقود إلى صفحة في المنصة. عُد إلى «الملفات المربوطة» واختر منها.',
    home: 'الملفات المربوطة',
  },

  crash: {
    title: 'تعذّر عرض هذه الصفحة',
    body: 'حدث خطأ غير متوقّع في المتصفح فتوقّف عرض الصفحة، ولم يتغيّر شيء في الملفات ولا في Basecamp. أعد تحميل الصفحة، وإن تكرّر ذلك فأبلغ مسؤول المنصة.',
    reload: 'إعادة تحميل الصفحة',
  },

  errors: {
    network: 'تعذّر الاتصال. تحقق من الشبكة وأعد المحاولة',
    invalidResponse: 'وصل من الخادم ردّ غير متوقع. أعد المحاولة، وإن تكرر ذلك فأبلغ مسؤول المنصة.',
    unauthorized: 'انتهت جلسة الدخول. جارٍ تحويلك إلى صفحة الدخول؛ إن لم يحدث ذلك فأعد تحميل الصفحة.',
    forbidden: 'هذه العملية تتطلب صلاحية مسؤول',
    notFound: 'لم يُعثر على ما طلبته. عُد إلى «الملفات المربوطة» واختر منها.',
    tooManyRequests: 'الطلبات كثيرة الآن. انتظر قليلاً ثم أعد المحاولة.',
    authUnavailable: 'تعذّر التحقق من جلسة الدخول الآن. أعد المحاولة بعد لحظات.',
    server: 'حدث خطأ في النظام. أعد المحاولة بعد قليل',
    conflict: 'تغيّر ما تعدّله في أثناء طلبك، فلم يُحفظ شيء. حدّث الصفحة ثم أعد المحاولة.',
    generic: 'تعذّر إتمام الطلب. أعد المحاولة، وإن تكرر ذلك فأبلغ مسؤول المنصة.',
  },
  common: {
    retry: 'إعادة المحاولة',
    cancel: 'إلغاء',
    completion: 'نسبة الإنجاز',
  },
} as const
