export const PRACTICE_AREA_SEARCH_TITLES = Object.freeze({
  "family-law": "وکیل خانواده اهواز | طلاق، مهریه و حضانت",
  "criminal-law": "وکیل کیفری اهواز | دفاع در دادسرا و دادگاه",
  "property-law": "وکیل ملکی اهواز | خلع ید، تخلیه و سند رسمی",
  "registration-law": "وکیل ثبتی اهواز | اسناد رسمی و ثبت ملک",
  "contracts-and-obligations": "وکیل قرارداد اهواز | تنظیم، فسخ و تعهدات",
  "claims-and-enforcement": "وکیل چک برگشتی اهواز | مطالبه وجه و سفته",
  "legal-consultation": "مشاوره حقوقی اهواز | بررسی پرونده و مسیر قانونی",
  "labor-social-security": "وکیل اداره کار اهواز | حقوق و مزایای کار",
  "administrative-law": "وکیل دیوان عدالت اداری اهواز | دعاوی اداری",
  "tax-law": "وکیل مالیاتی اهواز | اعتراض به برگ تشخیص و اختلاف مالیاتی",
  "insurance-liability": "وکیل بیمه اهواز | مطالبه خسارت و مسئولیت",
  "commercial-law": "وکیل دعاوی تجاری اهواز | اختلافات شرکت و قرارداد",
  "inheritance-estate": "وکیل ارث اهواز | انحصار وراثت و تقسیم ترکه",
});

export const PRACTICE_AREA_META_TITLES = Object.freeze({
  "family-law": "وکیل خانواده اهواز",
  "criminal-law": "وکیل کیفری اهواز",
  "property-law": "وکیل ملکی اهواز",
  "registration-law": "وکیل ثبتی اهواز",
  "contracts-and-obligations": "وکیل قرارداد اهواز",
  "claims-and-enforcement": "وکیل چک برگشتی اهواز",
  "legal-consultation": "مشاوره حقوقی اهواز",
  "labor-social-security": "وکیل اداره کار اهواز",
  "administrative-law": "وکیل دیوان عدالت اداری اهواز",
  "tax-law": "وکیل مالیاتی اهواز",
  "insurance-liability": "وکیل بیمه اهواز",
  "commercial-law": "وکیل دعاوی تجاری اهواز",
  "inheritance-estate": "وکیل ارث اهواز",
});

export const PRACTICE_AREA_TARGET_QUERIES = Object.freeze({
  "family-law": {
    primary: "وکیل خانواده اهواز",
    supporting: ["وکیل طلاق اهواز", "وکیل مهریه اهواز", "وکیل نفقه اهواز", "وکیل حضانت اهواز"],
    evidence: "SERP",
  },
  "criminal-law": {
    primary: "وکیل کیفری اهواز",
    supporting: ["وکیل کلاهبرداری اهواز", "وکیل خیانت در امانت اهواز", "وکیل جعل اسناد اهواز", "وکیل سرقت اهواز"],
    evidence: "SERP",
  },
  "property-law": {
    primary: "وکیل ملکی اهواز",
    supporting: ["وکیل خلع ید اهواز", "وکیل تخلیه ملک اهواز", "وکیل الزام به تنظیم سند رسمی اهواز", "وکیل سرقفلی اهواز"],
    observed: ["بهترین وکیل خلع ید و تخلیه در اهواز", "بهترین وکیل ملکی در اهواز"],
    evidence: "GSC+SERP",
  },
  "registration-law": {
    primary: "وکیل ثبتی اهواز",
    supporting: ["وکیل ابطال سند رسمی اهواز", "وکیل اصلاح سند ملک اهواز", "وکیل اعتراض به عملیات ثبتی اهواز"],
    evidence: "SERP",
  },
  "contracts-and-obligations": {
    primary: "وکیل قرارداد اهواز",
    supporting: ["وکیل فسخ قرارداد اهواز", "وکیل الزام به انجام تعهد اهواز", "وکیل مطالبه خسارت قرارداد اهواز"],
    evidence: "SERP",
  },
  "claims-and-enforcement": {
    primary: "وکیل چک برگشتی اهواز",
    supporting: ["وکیل سفته اهواز", "مطالبه وجه چک اهواز", "وکیل وصول مطالبات اهواز"],
    evidence: "SERP",
  },
  "legal-consultation": {
    primary: "مشاوره حقوقی اهواز",
    supporting: ["وکیل حقوقی اهواز", "مشاوره حقوقی ملکی اهواز", "مشاوره حقوقی کیفری اهواز"],
    observed: ["بهترین موسسه حقوقی در اهواز"],
    evidence: "GSC+SERP",
  },
  "labor-social-security": {
    primary: "وکیل اداره کار اهواز",
    supporting: ["وکیل شکایت اداره کار اهواز", "مطالبه حقوق و مزایا اهواز", "وکیل تأمین اجتماعی اهواز"],
    evidence: "SERP",
  },
  "administrative-law": {
    primary: "وکیل دیوان عدالت اداری اهواز",
    supporting: ["اعتراض به رأی کمیسیون شهرداری اهواز", "دعاوی استخدامی اهواز", "اعتراض به تصمیمات اداری اهواز"],
    evidence: "SERP",
  },
  "tax-law": {
    primary: "وکیل مالیاتی اهواز",
    supporting: ["مشاور مالیاتی اهواز", "اعتراض به برگ تشخیص مالیات اهواز", "اعتراض به برگ قطعی مالیات اهواز", "وکیل مالیات ارزش افزوده اهواز"],
    observed: ["بهترین وکیل مالیاتی در اهواز", "مشاور مالیاتی در اهواز", "بهترین مشاوره مالیاتی در اهواز"],
    evidence: "GSC+SERP",
  },
  "insurance-liability": {
    primary: "وکیل بیمه اهواز",
    supporting: ["مطالبه خسارت بیمه اهواز", "اعتراض به رد خسارت بیمه اهواز", "وکیل مسئولیت مدنی اهواز"],
    evidence: "SERP",
  },
  "commercial-law": {
    primary: "وکیل دعاوی تجاری اهواز",
    supporting: ["وکیل اختلافات شرکت اهواز", "وکیل قرارداد تجاری اهواز", "مطالبه مطالبات تجاری اهواز"],
    evidence: "SERP",
  },
  "inheritance-estate": {
    primary: "وکیل ارث اهواز",
    supporting: ["وکیل انحصار وراثت اهواز", "وکیل تقسیم ترکه اهواز", "وکیل اختلاف وراث اهواز"],
    observed: ["بهترین وکیل ارث در اهواز"],
    evidence: "GSC+SERP",
  },
});

export function getPracticeAreaSearchTitle(slug, fallback = "") {
  return PRACTICE_AREA_SEARCH_TITLES[slug] || fallback;
}

export function getPracticeAreaMetaTitle(slug, fallback = "") {
  return PRACTICE_AREA_META_TITLES[slug] || fallback;
}
