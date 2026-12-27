"use client";

const toggleStyle = {
  display: "grid",
  placeItems: "center",
  width: 54,
  height: 54,
  padding: 0,
  border: "1px solid rgba(255,250,239,.95)",
  borderRadius: "50%",
  background: "#16a34a",
  color: "#ffffff",
  boxShadow: "0 6px 20px rgba(5,20,35,.25)",
  cursor: "pointer",
  pointerEvents: "auto",
  appearance: "none",
  WebkitAppearance: "none",
  transition: "transform .18s ease, box-shadow .18s ease",
};

export default function SocialContactDockToggle({ open = false, onClick, disabled = false }) {
  return (
    <button
      className="site-contact-toggle"
      type="button"
      aria-label={disabled ? "در حال آماده‌سازی راه‌های ارتباطی" : open ? "بستن راه‌های ارتباطی" : "نمایش راه‌های ارتباطی"}
      aria-expanded={open}
      aria-controls={open ? "contact-dock-panel" : undefined}
      aria-busy={disabled}
      onClick={onClick}
      disabled={disabled}
      style={toggleStyle}
    >
      {open
        ? <svg aria-hidden="true" width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="m6 6 12 12M18 6 6 18" /></svg>
        : <svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.8 19.8 0 0 1-8.63-3.07 19.4 19.4 0 0 1-6-6A19.8 19.8 0 0 1 2.12 4.2 2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.12.9.33 1.78.63 2.62a2 2 0 0 1-.45 2.11L8 9.73a16 16 0 0 0 6 6l1.28-1.29a2 2 0 0 1 2.11-.45c.84.3 1.72.51 2.62.63A2 2 0 0 1 22 16.92Z" /></svg>}
    </button>
  );
}
