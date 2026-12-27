export default function Loading() {
  return (
    <div className="route-loading" dir="rtl" role="status" aria-live="polite" aria-label="در حال بارگذاری صفحه">
      <div className="route-loading-mark" aria-hidden="true">و</div>
      <span className="route-loading-line" />
      <small>در حال آماده‌سازی محتوا...</small>
    </div>
  );
}
