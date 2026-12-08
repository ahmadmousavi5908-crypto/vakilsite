"use client";

import { useEffect } from "react";

export default function GlobalMobileMenuController({ children }) {
  useEffect(() => {
    const root = document.getElementById("site-mobile-menu-root");
    if (!root) return undefined;

    const closeOnOutside = (event) => {
      if (!root.contains(event.target)) root.removeAttribute("open");
    };
    const closeOnEscape = (event) => {
      if (event.key === "Escape") root.removeAttribute("open");
    };
    const closeAfterNavigation = (event) => {
      if (!(event.target instanceof Element)) return;
      if (event.target.closest("#site-mobile-menu-root a")) {
        root.removeAttribute("open");
      }
    };

    document.addEventListener("pointerdown", closeOnOutside);
    document.addEventListener("keydown", closeOnEscape);
    document.addEventListener("click", closeAfterNavigation);

    return () => {
      document.removeEventListener("pointerdown", closeOnOutside);
      document.removeEventListener("keydown", closeOnEscape);
      document.removeEventListener("click", closeAfterNavigation);
    };
  }, []);

  return children;
}
