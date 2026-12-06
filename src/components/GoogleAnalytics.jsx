"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { getContactClickSource, getGoogleAnalyticsMeasurementId, getLeadMethodFromHref, getRequestCtaLocation, isProductionAnalyticsHost, trackLeadContact, trackRequestCtaClick, trackRequestFormViewed } from "../lib/google-analytics.mjs";

export default function GoogleAnalytics({ measurementId }) {
  const id = getGoogleAnalyticsMeasurementId(measurementId);
  const pathname = usePathname();

  useEffect(() => {
    if (!isProductionAnalyticsHost(window.location.hostname) || !id || !pathname || pathname.startsWith("/admin")) return undefined;

    window.dataLayer = window.dataLayer || [];
    window.gtag = window.gtag || function gtag() { window.dataLayer.push(arguments); };
    if (window.__vakilsiteGaConfigured !== id) {
      window.gtag("js", new Date());
      window.gtag("config", id);
      window.__vakilsiteGaConfigured = id;
    }

    const interactionEvents = ["pointerdown", "keydown", "touchstart"];
    let idleTimer;
    let requestFormObserver;

    const requestForm = document.querySelector(".request-form");
    if (requestForm && typeof window.IntersectionObserver === "function") {
      let formViewTracked = false;
      requestFormObserver = new window.IntersectionObserver((entries) => {
        if (formViewTracked || !entries.some((entry) => entry.isIntersecting && entry.intersectionRatio >= 0.35)) return;
        formViewTracked = true;
        trackRequestFormViewed(window.location.pathname);
        requestFormObserver.disconnect();
      }, { threshold: 0.35 });
      requestFormObserver.observe(requestForm);
    }

    function loadGoogleAnalytics() {
      if (window.__vakilsiteGaScriptLoaded) return;
      window.clearTimeout(idleTimer);
      interactionEvents.forEach((eventName) => {
        window.removeEventListener(eventName, loadGoogleAnalytics);
      });

      const script = document.createElement("script");
      script.async = true;
      script.src = `https://www.googletagmanager.com/gtag/js?id=${id}`;
      script.onerror = () => {
        window.__vakilsiteGaScriptLoaded = false;
      };
      window.__vakilsiteGaScriptLoaded = true;
      document.head.appendChild(script);
    }

    if (!window.__vakilsiteGaScriptLoaded) {
      interactionEvents.forEach((eventName) => {
        window.addEventListener(eventName, loadGoogleAnalytics, { once: true, passive: true });
      });
      idleTimer = window.setTimeout(loadGoogleAnalytics, 8000);
    }

    function handleContactClick(event) {
      if (!(event.target instanceof Element)) return;
      const anchor = event.target.closest("a[href]");
      if (!anchor) return;

      const href = anchor.getAttribute("href");
      if (typeof href === "string") {
        try {
          const target = new URL(href, window.location.href);
          if (target.origin === window.location.origin && target.hash === "#contact") {
            trackRequestCtaClick(window.location.pathname, getRequestCtaLocation(anchor));
          }
        } catch {}
      }

      const method = getLeadMethodFromHref(href);
      if (method) {
        trackLeadContact(method, window.location.pathname, getContactClickSource(anchor));
      }
    }

    document.addEventListener("click", handleContactClick, true);
    return () => {
      window.clearTimeout(idleTimer);
      interactionEvents.forEach((eventName) => {
        window.removeEventListener(eventName, loadGoogleAnalytics);
      });
      document.removeEventListener("click", handleContactClick, true);
      requestFormObserver?.disconnect();
    };
  }, [id, pathname]);

  if (!id || !pathname || pathname.startsWith("/admin")) return null;
  return null;
}
