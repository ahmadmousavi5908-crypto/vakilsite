function officialLaw(id, label) {
  return {
    id: "dotic-" + id,
    label,
    url: "https://dotic.ir/news/" + id,
    source_type: "official_law",
    relation_type: "primary_authority",
    publisher: "پایگاه ملی اطلاع‌رسانی قوانین و مقررات کشور",
  };
}

function officialRegulation(id, label) {
  return {
    id: "dotic-" + id,
    label,
    url: "https://dotic.ir/news/" + id,
    source_type: "government",
    relation_type: "primary_authority",
    publisher: "پایگاه ملی اطلاع‌رسانی قوانین و مقررات کشور",
  };
}

export const OFFICIAL_ARTICLE_SOURCES = Object.freeze({
  "inheritance-certificate-and-estate-division-1405": [
    officialLaw("4254", "قانون مدنی؛ مقررات ارث و وصیت"),
  ],
  "civil-claim-checklist": [
    officialLaw("5077", "قانون آیین دادرسی دادگاه‌های عمومی و انقلاب در امور مدنی"),
  ],
  "criminal-investigation-lawyer": [
    officialLaw("5584", "قانون آیین دادرسی کیفری"),
  ],
  "contract-before-signing": [
    officialLaw("4254", "قانون مدنی؛ قواعد عمومی قراردادها"),
    officialLaw("5142", "قانون تجارت"),
  ],
  "family-dispute-first-steps": [
    officialLaw("4821", "قانون حمایت خانواده"),
    officialLaw("4254", "قانون مدنی"),
  ],
  "check-and-promissory-note-claim": [
    officialLaw("5237", "قانون صدور چک"),
    officialLaw("5077", "قانون آیین دادرسی مدنی"),
  ],
  "mahrieh-and-family-financial-claims": [
    officialLaw("4821", "قانون حمایت خانواده"),
    officialLaw("4254", "قانون مدنی"),
  ],
  "appeal-against-court-judgment": [
    officialLaw("5077", "قانون آیین دادرسی مدنی؛ مقررات اعتراض به رأی"),
  ],
  "civil-judgment-enforcement": [
    officialLaw("4794", "قانون نحوه اجرای محکومیت‌های مالی"),
    officialLaw("5077", "قانون آیین دادرسی مدنی"),
  ],
  "property-dispute-documents": [
    officialLaw("4254", "قانون مدنی؛ مقررات مالکیت و اسناد"),
    officialRegulation("18306", "آیین‌نامه اجرایی ماده ۱۰ قانون الزام به ثبت رسمی معاملات اموال غیرمنقول"),
  ],
  "fraud-and-breach-of-trust-complaint": [
    officialLaw("5271", "قانون مجازات اسلامی؛ مقررات جرایم علیه اموال"),
    officialLaw("5584", "قانون آیین دادرسی کیفری"),
  ],
  "difference-khale-yad-eviction-tasarruf-adwani": [
    officialLaw("4254", "قانون مدنی؛ مقررات مالکیت و تصرف"),
    officialLaw("5077", "قانون آیین دادرسی مدنی"),
  ],
});
