import Image from "next/image";
import Link from "next/link";
import DockDismissButton from "./DockDismissButton";

export default function AttorneyProfileDock() {
  return (
      <details
        id="attorney-profile-dock-root"
        className="attorney-profile-dock-root"
        dir="rtl"
        style={{
          position: "fixed",
          left: "max(12px, env(safe-area-inset-left))",
          bottom: "max(78px, calc(env(safe-area-inset-bottom) + 76px))",
          zIndex: 1050,
          fontFamily: "inherit",
        }}
      >
        <summary
          className="attorney-profile-cta"
          aria-label="دیدن وکیل"
          aria-controls="attorney-profile-panel"
          title="معرفی وکیل"
        >
          <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="8" r="3.2" />
            <path d="M5.5 20a6.5 6.5 0 0 1 13 0" />
          </svg>
          <span data-attorney-profile-toggle-label>دیدن وکیل</span>
        </summary>
        <DockDismissButton targetId="attorney-profile-dock-root" label="بستن معرفی وکیل" />
        <section
          id="attorney-profile-panel"
          role="dialog"
          aria-label="معرفی وکیل"
          style={{
            position: "absolute",
            zIndex: 2,
            left: 0,
            bottom: 66,
            width: "min(350px, calc(100vw - 28px))",
            maxHeight: "min(72vh, 570px)",
            overflowY: "auto",
            padding: 17,
            border: "1px solid #e2d8c7",
            borderRadius: 16,
            background: "#fffefa",
            color: "#18334b",
            boxShadow: "0 16px 42px rgba(5,20,35,.22)",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 13, paddingBottom: 13, borderBottom: "1px solid #e9e1d3" }}>
            <Image src="/images/lawyer.jpg" alt="سید احمد موسوی، وکیل پایه یک دادگستری" width={76} height={88} sizes="76px" quality={82} loading="lazy" style={{ width: 76, height: 88, objectFit: "cover", objectPosition: "center 25%", borderRadius: 11, border: "1px solid #dfd0b2" }} />
            <div style={{ display: "grid", gap: 5, minWidth: 0 }}>
              <strong style={{ fontSize: 16 }}>سید احمد موسوی</strong>
              <span style={{ fontSize: 12, color: "#8d7145" }}>وکیل پایه یک دادگستری</span>
              <span style={{ fontSize: 11, color: "#687789" }}>عضو مرکز وکلای قوه قضائیه</span>
            </div>
          </div>
          <p style={{ margin: "13px 0", fontSize: 12, lineHeight: 2.15, color: "#536477" }}>
            دارای کارشناسی ارشد حقوق و نویسنده مقاله و کتاب. رویکرد کاری بر شناخت دقیق موضوع، بررسی مدارک و مرحله رسیدگی و توضیح مسیرهای قانونی قابل بررسی است.
          </p>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
            {[
              ["شماره پروانه", "74516"],
              ["تحصیلات", "کارشناسی ارشد حقوق"],
              ["عضویت", "مرکز وکلای قوه قضائیه"],
              ["محل فعالیت", "اهواز، خوزستان"],
            ].map(([label, value]) => (
              <div key={label} style={{ padding: 9, borderRadius: 9, background: "#f5f1e8", minWidth: 0 }}>
                <span style={{ display: "block", color: "#8a806f", fontSize: 10, marginBottom: 4 }}>{label}</span>
                <strong style={{ display: "block", color: "#203b54", fontSize: 11, lineHeight: 1.8 }}>{value}</strong>
              </div>
            ))}
          </div>
          <p style={{ margin: "12px 0", fontSize: 10, lineHeight: 2, color: "#7b8792" }}>ثبت درخواست اولیه از سراسر ایران امکان‌پذیر است؛ پذیرش هر پرونده پس از بررسی جداگانه انجام می‌شود.</p>
          <Link href="/about" style={{ display: "flex", alignItems: "center", justifyContent: "center", minHeight: 44, borderRadius: 9, background: "#173550", color: "#f4e6c7", textDecoration: "none", fontSize: 12, fontWeight: 700 }}>مشاهده معرفی کامل وکیل ←</Link>
        </section>
      </details>
  );
}
