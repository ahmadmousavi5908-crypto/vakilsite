"use client";

import { useEffect } from "react";

export default function GlobalMobileMenuController({ children } = {}) {
  useEffect(() => {
    const root = document.getElementById("site-mobile-menu-root");
    const summary = root?.querySelector("summary");
    if (!root) return undefined;

    const syncSummary = () => {
      if (!summary) return;
      const label = root.open ? "بستن فهرست سایت" : "باز کردن فهرست سایت";
      summary.setAttribute("aria-label", label);
      summary.setAttribute("aria-expanded", String(root.open));
      summary.setAttribute("title", root.open ? "بستن فهرست" : "فهرست سایت");
    };

    const close = () => {
      root.removeAttribute("open");
      syncSummary();
    };

    const handleToggle = () => {
      syncSummary();
      if (root.open) {
        window.dispatchEvent(new CustomEvent("vakilsite:dock-open", { detail: "menu" }));
      }
    };

    const closeOnOutside = (event) => {
      if (!root.contains(event.target)) close();
    };
    const closeOnEscape = (event) => {
      if (event.key === "Escape") close();
    };
    const closeAfterNavigation = (event) => {
      if (!(event.target instanceof Element)) return;
      if (event.target.closest("#site-mobile-menu-root a")) close();
    };
    const closeOnOtherDock = (event) => {
      if (event.detail !== "menu") close();
    };

    root.addEventListener("toggle", handleToggle);
    document.addEventListener("pointerdown", closeOnOutside, true);
    document.addEventListener("keydown", closeOnEscape);
    document.addEventListener("click", closeAfterNavigation);
    window.addEventListener("vakilsite:dock-open", closeOnOtherDock);
    syncSummary();

    return () => {
      root.removeEventListener("toggle", handleToggle);
      document.removeEventListener("pointerdown", closeOnOutside, true);
      document.removeEventListener("keydown", closeOnEscape);
      document.removeEventListener("click", closeAfterNavigation);
      window.removeEventListener("vakilsite:dock-open", closeOnOtherDock);
    };
  }, []);

  return children ?? null;
}
