export const businessLegalReadinessAnswers = Object.freeze([
  { value: "yes", label: "بله" },
  { value: "no", label: "خیر" },
  { value: "unsure", label: "مطمئن نیستم" },
  { value: "not_applicable", label: "در کسب‌وکار من کاربرد ندارد" },
]);

export const businessLegalReadinessSections = Object.freeze([
  {
    id: "identity-authority",
    title: "۱. هویت و اختیارات کسب‌وکار",
    description: "برای شرکت‌ها، صاحبان کسب‌وکار و افرادی که به نمایندگی امضا می‌کنند.",
    questions: [
      {
        id: "company-records",
        question: "آخرین مدارک ثبت، آگهی تغییرات و اطلاعات صاحبان امضای مجاز در دسترس و به‌روز است؟",
        action: "آخرین نسخه مدارک ثبتی و آگهی‌های تغییرات را گردآوری و اختیار امضای قراردادها را با آن‌ها تطبیق دهید.",
        servicePath: "/services/registration-law",
      },
      {
        id: "delegated-authority",
        question: "حدود اختیار مدیران، نمایندگان و افرادی که تعهد مالی یا قراردادی ایجاد می‌کنند روشن و مستند است؟",
        action: "حدود اختیار امضا، نمایندگی، تأیید خرید و تعهدات مالی را مکتوب و قابل پیگیری کنید.",
        servicePath: "/services/commercial-law",
      },
    ],
  },
  {
    id: "contracts",
    title: "۲. قراردادها و تعهدات",
    description: "برای فروش، خرید، پیمانکاری، خدمات، مشارکت و همکاری‌های مستمر.",
    questions: [
      {
        id: "written-contracts",
        question: "برای همکاری‌های مهم، قرارداد مکتوب با موضوع، مبلغ، تعهدات، زمان‌بندی و شرایط خاتمه دارید؟",
        action: "قراردادهای اصلی را از نظر موضوع، تعهد هر طرف، مبلغ، زمان انجام، تغییرات و شرایط خاتمه دسته‌بندی و بازبینی کنید.",
        servicePath: "/services/contracts-and-obligations",
      },
      {
        id: "contract-evidence",
        question: "الحاقیه‌ها، تأیید تغییرات، مکاتبات و تحویل کار در کنار قرارداد نگهداری می‌شوند؟",
        action: "برای هر قرارداد یک پرونده مستند شامل نسخه نهایی، الحاقیه‌ها، مکاتبات و تأیید تحویل ایجاد کنید.",
        servicePath: "/services/contracts-and-obligations",
      },
    ],
  },
  {
    id: "sales-receivables",
    title: "۳. فروش، اسناد و مطالبات",
    description: "برای فروشندگان، پیمانکاران، تأمین‌کنندگان و کسب‌وکارهای اعتباری.",
    questions: [
      {
        id: "delivery-evidence",
        question: "برای کالا یا خدمات تحویل‌شده، فاکتور، رسید تحویل یا تأیید انجام کار قابل بازیابی دارید؟",
        action: "مدارک صدور فاکتور، تحویل کالا، صورت‌وضعیت و تأیید انجام خدمات را به هر معامله متصل کنید.",
        servicePath: "/services/claims-and-enforcement",
      },
      {
        id: "payment-calendar",
        question: "سررسید چک، سفته، ضمانت‌نامه و مطالبات در تقویم یا سامانه مشخص ثبت و پیگیری می‌شود؟",
        action: "فهرست اسناد و مطالبات را با مبلغ، طرف معامله، سررسید، وضعیت وصول و مدارک پشتیبان به‌روز کنید.",
        servicePath: "/services/claims-and-enforcement",
      },
    ],
  },
  {
    id: "employment",
    title: "۴. نیروی انسانی و تأمین اجتماعی",
    description: "اگر کارمند، کارگر یا نیروی قراردادی دارید.",
    questions: [
      {
        id: "employment-contracts",
        question: "برای نیروهای مشمول قانون کار، قرارداد و شرح وظایف متناسب با رابطه کاری تنظیم و نگهداری می‌شود؟",
        action: "قراردادها، شرح وظایف، تاریخ شروع و تغییرات شرایط کار را منظم و قابل دسترس نگه دارید.",
        servicePath: "/services/labor-social-security",
      },
      {
        id: "payroll-insurance",
        question: "سوابق پرداخت، حضور و غیاب، مرخصی، فیش حقوقی و بیمه کارکنان قابل ارائه است؟",
        action: "سوابق حقوق و مزایا، حضور و غیاب، مرخصی و ارسال فهرست بیمه را با اسناد مالی تطبیق دهید.",
        servicePath: "/services/labor-social-security",
      },
    ],
  },
  {
    id: "tax-records",
    title: "۵. مالیات و اسناد مالی",
    description: "برای اشخاص حقیقی و حقوقی دارای فعالیت اقتصادی.",
    questions: [
      {
        id: "tax-notices",
        question: "ابلاغیه‌ها، مکاتبات مالیاتی، فاکتورها و سوابق ارسال اطلاعات در محل مشخص ثبت و پیگیری می‌شوند؟",
        action: "مسئول پیگیری ابلاغیه‌ها و محل نگهداری اسناد مالی را مشخص کنید؛ مهلت هر ابلاغیه باید جداگانه و با توجه به متن آن بررسی شود.",
        servicePath: "/services/tax-law",
      },
    ],
  },
  {
    id: "property",
    title: "۶. محل فعالیت و اموال",
    description: "اگر مالک، مستأجر یا بهره‌بردار محل کسب یا انبار هستید.",
    questions: [
      {
        id: "premises-documents",
        question: "سند مالکیت یا قرارداد اجاره، صورت‌جلسه تحویل و توافق‌های مربوط به تعمیرات و هزینه‌ها در دسترس است؟",
        action: "سند یا اجاره‌نامه، صورت‌جلسه تحویل، رسیدها و توافق‌های مربوط به تعمیرات و تخلیه را یکجا نگهداری کنید.",
        servicePath: "/services/property-law",
      },
    ],
  },
  {
    id: "notices-disputes",
    title: "۷. ابلاغ‌ها و اختلافات",
    description: "برای جلوگیری از گم‌شدن مکاتبات رسمی و از دست‌رفتن فرصت بررسی.",
    questions: [
      {
        id: "official-notices",
        question: "ابلاغیه‌های قضایی، اداری و قراردادی به مسئول مشخص ارجاع می‌شوند و تاریخ دریافت آن‌ها ثبت می‌شود؟",
        action: "مسئول دریافت و ارجاع مکاتبات را تعیین کنید و تاریخ دریافت هر ابلاغ را ثبت کنید؛ مهلت قانونی را از روی این چک‌لیست حدس نزنید.",
        servicePath: "/services/legal-consultation",
      },
    ],
  },
  {
    id: "records-confidentiality",
    title: "۸. نگهداری اسناد و محرمانگی",
    description: "برای اسناد مالی، قراردادها، اطلاعات کارکنان و اطلاعات مشتریان.",
    questions: [
      {
        id: "document-access",
        question: "دسترسی به قراردادها، اطلاعات کارکنان و اسناد مالی فقط در اختیار افراد مجاز است و نسخه پشتیبان دارید؟",
        action: "سطح دسترسی کارکنان به اسناد را بازبینی و برای فایل‌های مهم نسخه پشتیبان امن و قابل بازیابی نگهداری کنید.",
        servicePath: "/services/contracts-and-obligations",
      },
    ],
  },
]);

export const BUSINESS_READINESS_TOTAL_QUESTIONS = businessLegalReadinessSections.reduce(
  (total, section) => total + section.questions.length,
  0,
);
