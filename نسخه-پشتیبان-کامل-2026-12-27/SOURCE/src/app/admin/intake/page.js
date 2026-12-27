import Link from "next/link";
import { redirect } from "next/navigation";
import { requireAdmin } from "../../../lib/supabase/admin";
import { deleteClientIntakeRequest } from "./actions";
import ConfirmSubmitButton from "../../../components/ConfirmSubmitButton";
import "../../../styles/admin-intake.css";

export const metadata = {
  title: "درخواست‌های اولیه | مدیریت",
  robots: { index: false, follow: false },
};

function formatIranDate(value) {
  if (!value) return "—";
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return "—";
  return new Intl.DateTimeFormat("fa-IR-u-ca-persian", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Tehran",
  }).format(date);
}

const AREA_LABELS = {
  "criminal-law": "کیفری",
  "family-law": "خانواده",
  "property-law": "ملکی",
  "contracts-and-obligations": "قراردادها",
  "claims-and-enforcement": "مطالبات و اجرا",
  "registration-law": "ثبتی",
  "labor-social-security": "کار و تأمین اجتماعی",
  "administrative-law": "اداری",
  "tax-law": "مالیاتی",
  "insurance-liability": "بیمه و مسئولیت",
  "commercial-law": "تجاری",
  "inheritance-estate": "ارث و ترکه",
  "legal-consultation": "مشاوره اولیه",
};

export default async function AdminIntakePage({ searchParams }) {
  const params = await searchParams;
  let access;
  try {
    access = await requireAdmin();
  } catch {
    redirect("/admin/login?error=authorization");
  }

  if (!access.configured) redirect("/admin/login?error=config");
  if (access.authenticationAvailable === false || access.adminCheckAvailable === false) {
    redirect("/admin/login?error=authorization");
  }
  if (!access.user) redirect("/admin/login");
  if (!access.isAdmin) redirect("/admin/login?error=unauthorized");

  let requests = [];
  let readError = null;
  try {
    const { data, error } = await access.supabase.rpc("get_client_intake_requests", { p_limit: 100 });
    if (error) readError = "خواندن درخواست‌ها انجام نشد. مجوز مدیر و وضعیت مهاجرت پایگاه داده را بررسی کنید.";
    else requests = Array.isArray(data) ? data : [];
  } catch {
    readError = "ارتباط امن با پایگاه داده برقرار نشد.";
  }

  return (
    <div className="admin-shell" dir="rtl">
      <aside className="admin-sidebar">
        <Link className="admin-brand" href="/admin">
          <span className="admin-brand-mark">و</span>
          <span><strong>مدیریت سایت</strong><small>پنل خدمات حقوقی</small></span>
        </Link>
        <nav className="admin-nav" aria-label="منوی مدیریت">
          <Link href="/admin">داشبورد</Link>
          <Link href="/admin/mavis">مرکز دانش MAVIS</Link>
          <Link href="/admin/mavis/articles">مقالات</Link>
          <Link className="active" href="/admin/intake">درخواست‌های اولیه</Link>
        </nav>
        <div className="admin-sidebar-foot">
          <span>دسترسی مدیر</span>
          <Link href="/">مشاهده وب‌سایت ←</Link>
        </div>
      </aside>

      <div className="admin-main">
        <header className="admin-topbar">
          <div><span>فضای مدیریت</span><strong>درخواست‌های اولیه</strong></div>
          <Link href="/admin">بازگشت به داشبورد</Link>
        </header>

        <main className="admin-content">
          <section className="admin-welcome">
            <div>
              <span className="admin-eyebrow">PRIVATE CLIENT INTAKE</span>
              <h1>درخواست‌های پیگیری</h1>
              <p>فقط اطلاعات تماس و دسته‌بندی درخواست نمایش داده می‌شود؛ شرح پرونده و مدارک در این سامانه ذخیره نمی‌شوند.</p>
            </div>
            <div className="admin-status"><i /> دسترسی مدیر تأیید شده</div>
          </section>

          {params?.deleted && <div className="admin-alert success" role="status">درخواست حذف شد.</div>}
          {params?.error && <div className="admin-alert error" role="alert">حذف درخواست انجام نشد.</div>}
          {readError && <div className="admin-alert error" role="alert">{readError}</div>}

          <section className="admin-stats">
            <article><span>درخواست‌های قابل مشاهده</span><strong>{requests.length.toLocaleString("fa-IR")}</strong><small>حداکثر ۱۰۰ درخواست اخیر</small></article>
            <article><span>دوره نگهداری</span><strong>۹۰ روز</strong><small>حذف خودکار ساعتی پس از انقضا</small></article>
            <article><span>اطلاعات پرونده</span><strong>ذخیره نمی‌شود</strong><small>بدون شرح آزاد یا پیوست</small></article>
          </section>

          <section className="admin-panel">
            <div className="admin-panel-heading">
              <div><span className="admin-eyebrow">CALLBACK REQUESTS</span><h2>فهرست درخواست‌ها</h2><p>برای تماس، شماره را لمس کنید. پس از بررسی درخواست می‌توانید آن را حذف کنید.</p></div>
            </div>

            {requests.length === 0 && !readError ? (
              <div className="admin-intake-empty">هنوز درخواست اولیه‌ای ثبت نشده است.</div>
            ) : (
              <div className="admin-intake-table-wrap">
                <table className="admin-intake-table">
                  <thead><tr><th>نام</th><th>شماره تماس</th><th>حوزه</th><th>شهر</th><th>زمان رضایت</th><th>رضایت</th><th>عملیات</th></tr></thead>
                  <tbody>
                    {requests.map((request) => (
                      <tr key={request.id}>
                        <td>{request.name}</td>
                        <td><a href={"tel:" + request.phone} dir="ltr">{request.phone}</a></td>
                        <td>{AREA_LABELS[request.legal_area] || "سایر"}</td>
                        <td>{request.city}</td>
                        <td>{formatIranDate(request.consent_at)}</td>
                        <td>{request.consent_version === "2026-12-06" ? "ثبت شده" : "نیازمند بررسی"}</td>
                        <td>
                          <form action={deleteClientIntakeRequest}>
                            <input type="hidden" name="requestId" value={request.id} />
                            <ConfirmSubmitButton className="admin-intake-delete" confirmMessage="این درخواست و اطلاعات تماس آن برای همیشه حذف می‌شود. ادامه می‌دهید؟">حذف</ConfirmSubmitButton>
                          </form>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          <section className="admin-help">
            <strong>محرمانگی و پیگیری</strong>
            <p>اطلاعات فقط برای پاسخ به درخواست ثبت شده‌اند. از درج شرح پرونده، مدارک یا اطلاعات اشخاص ثالث در یادداشت‌های خارج از سامانه خودداری کنید. ثبت درخواست به معنی پذیرش وکالت نیست.</p>
          </section>
          <span className="admin-user-note">حساب مدیر: {access.user.email || "حساب تأییدشده"}</span>
        </main>
      </div>
    </div>
  );
}
