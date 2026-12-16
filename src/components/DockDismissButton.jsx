"use client";

export default function DockDismissButton({ targetId, label }) {
  function dismiss() {
    const root = document.getElementById(targetId);
    if (!root || !root.hasAttribute("open")) return;
    root.removeAttribute("open");
    root.querySelector("summary")?.focus({ preventScroll: true });
  }

  return (
    <button
      type="button"
      className="dock-dismiss-backdrop"
      aria-label={label}
      tabIndex={-1}
      onClick={dismiss}
    />
  );
}
