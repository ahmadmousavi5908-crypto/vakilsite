"use client";

import { useEffect } from "react";

export default function AttorneyProfileDockController({ children }) {
  useEffect(() => {
    const root = document.getElementById("attorney-profile-dock-root");
    const summary = root?.querySelector("summary");
    const label = summary?.querySelector("[data-attorney-profile-toggle-label]");
    if (!root || !summary) return undefined;

    const syncLabel = () => {
      const open = root.open;
      summary.setAttribute("aria-label", open ? "بستن معرفی وکیل" : "دیدن وکیل");
      summary.setAttribute("aria-expanded", String(open));
      if (label) label.textContent = open ? "بستن معرفی" : "دیدن وکیل";
    };

    const handleToggle = () => {
      syncLabel();
      if (root.open) {
        window.dispatchEvent(new CustomEvent("vakilsite:dock-open", { detail: "profile" }));
      }
    };
    const closeOnOutside = (event) => {
      if (!root.contains(event.target)) {
        root.removeAttribute("open");
        syncLabel();
      }
    };
    const closeAfterNavigation = (event) => {
      if (!(event.target instanceof Element)) return;
      if (event.target.closest("#attorney-profile-dock-root a")) {
        root.removeAttribute("open");
        syncLabel();
      }
    };
    const closeOnEscape = (event) => {
      if (event.key === "Escape") {
        root.removeAttribute("open");
        syncLabel();
      }
    };
    const closeOnOtherDock = (event) => {
      if (event.detail !== "profile") {
        root.removeAttribute("open");
        syncLabel();
      }
    };

    root.addEventListener("toggle", handleToggle);
    document.addEventListener("pointerdown", closeOnOutside, true);
    document.addEventListener("keydown", closeOnEscape);
    document.addEventListener("click", closeAfterNavigation);
    window.addEventListener("vakilsite:dock-open", closeOnOtherDock);
    syncLabel();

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
