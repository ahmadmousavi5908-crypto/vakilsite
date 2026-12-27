const articleSearchMetadataOverrides = Object.freeze({
  "criminal-court-authority-restitution-real-estate-third-party-deed-annulment": {
    title: "رد مال غیرمنقول به ثالث؛ اختیار دادگاه کیفری",
    description:
      "بررسی اختلاف رویه درباره رد مال غیرمنقول منتقل‌شده به ثالث با سند رسمی و حدود اختیار دادگاه کیفری در رسیدگی به ابطال سند.",
  },
  "inheritance-certificate-and-estate-division-1405": {
    title: "گواهی انحصار وراثت ۱۴۰۵؛ مراحل و مهلت اعتراض",
    description:
      "از صدور خودکار گواهی توسط ثبت احوال تا مهلت اعتراض، تحریر ترکه و تفاوت گواهی با تقسیم اموال؛ مقررات جاری را بشناسید.",
  },
  "civil-claim-checklist": {
    title: "پیش از طرح دعوای حقوقی چه آماده کنیم؟",
    description:
      "از روشن کردن خواسته تا مرتب‌سازی اسناد؛ چک‌لیستی کاربردی برای اینکه پیش از مراجعه به مرجع قضایی، تصویر منظم‌تری از اختلاف خود داشته باشید.",
  },
  "criminal-investigation-lawyer": {
    title: "احضاریه دادسرا؛ حقوق و نکات مهم",
    description:
      "احضاریه را دقیق بخوانید، موضوع اتهام و زمان حضور را بررسی کنید و پیش از بیان مطالب مهم، از حقوق قانونی خود آگاه شوید.",
  },
  "contract-before-signing": {
    title: "بررسی قرارداد پیش از امضا؛ بندهای مهم",
    description:
      "موضوع قرارداد، تعهدات، زمان اجرا، مبلغ، ضمانت اجرا و شیوه حل اختلاف؛ نکاتی که بهتر است پیش از امضا روشن باشند.",
  },
});

export function getArticleSearchMetadataBySlug(slug) {
  const override = typeof slug === "string" ? articleSearchMetadataOverrides[slug] : null;
  return override ? { title: override.title, description: override.description } : null;
}

function firstNonEmptyText(values, fallback = "") {
  for (const value of values) {
    if (typeof value === "string" && value.trim()) return value.trim();
  }
  return fallback;
}

export function getArticleSearchMetadata(article) {
  if (!article || typeof article !== "object") {
    return { title: "مقاله حقوقی", description: "راهنمای حقوقی بر پایه قوانین ایران." };
  }

  const override = getArticleSearchMetadataBySlug(article.slug);

  return {
    title: firstNonEmptyText([
      override?.title,
      article.seoTitle,
      article.metaTitle,
      article.title,
    ], "مقاله حقوقی"),
    description: firstNonEmptyText([
      override?.description,
      article.seoDescription,
      article.excerpt,
      article.intro,
      article.title,
    ], "راهنمای حقوقی بر پایه قوانین ایران."),
  };
}
