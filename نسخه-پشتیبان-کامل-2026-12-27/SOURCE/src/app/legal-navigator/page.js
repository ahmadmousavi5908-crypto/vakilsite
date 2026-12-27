import "../../styles/non-home-pages.css";
import "../../styles/legal-navigator.css";
import LegalNavigator from "../../components/LegalNavigator";

export const metadata = {
  title: "راهنمای هوشمند انتخاب مسیر حقوقی | ماویس",
  description: "راهنمای عمومی ماویس برای دسته‌بندی موضوع حقوقی، شناخت مرحله پرونده و آماده‌سازی چک‌لیست جلسه در حوزه‌های کیفری، خانواده، ملکی، قراردادها و سایر خدمات.",
  alternates: { canonical: "/legal-navigator" },
  openGraph: {
    type: "website",
    locale: "fa_IR",
    title: "راهنمای هوشمند انتخاب مسیر حقوقی | ماویس",
    description: "موضوع و مرحله را مشخص کنید؛ چک‌لیست عمومی و صفحه خدمت مرتبط را دریافت کنید.",
    siteName: "وکیل سید احمد موسوی",
    url: "/legal-navigator",
    images: [{
      url: "/images/lawyer.jpg",
      alt: "تصویر سید احمد موسوی، وکیل پایه یک دادگستری در اهواز",
    }],
  },
};

export default function LegalNavigatorPage() {
  return <LegalNavigator />;
}
