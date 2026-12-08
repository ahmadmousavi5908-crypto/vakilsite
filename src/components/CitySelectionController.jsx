"use client";

import { useEffect } from "react";

export default function CitySelectionController({ children }) {
  useEffect(() => {
    const selector = document.querySelector(".city-list");
    if (!selector) return undefined;

    const handleCityClick = (event) => {
      if (!(event.target instanceof Element)) return;
      const button = event.target.closest("button[data-city]");
      if (!button || !selector.contains(button)) return;

      window.dispatchEvent(
        new CustomEvent("vakilsite:city-selected", {
          detail: button.dataset.city,
        }),
      );
    };

    selector.addEventListener("click", handleCityClick);
    return () => selector.removeEventListener("click", handleCityClick);
  }, []);

  return children;
}
