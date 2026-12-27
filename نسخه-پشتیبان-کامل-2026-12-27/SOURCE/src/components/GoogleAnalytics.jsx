"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { getContactClickSource, getGoogleAnalyticsMeasurementId, getLeadMethodFromHref, getRequestCtaLocation, isProductionAnalyticsHost, trackLeadContact, trackRequestCtaClick, trackNetworkQualitySample } from "../lib/google-analytics.mjs";
import { getIranianMobileCarrierName } from "../lib/performance/cloudflare-network-timing.mjs";
import { parseCloudflareNetworkTiming } from "../lib/performance/client-network-timing.mjs";

export default function GoogleAnalytics({ measurementId }) {
  const id = getGoogleAnalyticsMeasurementId(measurementId);
  const pathname = usePathname();

  useEffect(() => {
    if (!pathname || pathname !== "/" || !isProductionAnalyticsHost(window.location.hostname)) return undefined;
    if (window.navigator?.doNotTrack === "1" || window.navigator?.globalPrivacyControl === true) return undefined;

    const navigationEntry = window.performance?.getEntriesByType?.("navigation")?.[0];
    const navigationUrl = navigationEntry?.name;
    if (typeof navigationUrl !== "string") return undefined;
    try {
      if (new URL(navigationUrl).pathname !== "/") return undefined;
    } catch {
      return undefined;
    }

    const network = parseCloudflareNetworkTiming(navigationEntry.serverTiming);
    if (!getIranianMobileCarrierName(network?.carrier_asn)) return undefined;

    let active = true;
    let cleanup = null;
    let idleHandle = null;
    let fallbackTimer = null;

    const start = () => {
      if (!active) return;
      import("../lib/performance/network-quality-analytics.mjs")
        .then(({ startNetworkPerformanceDiagnostics }) => {
          if (active) cleanup = startNetworkPerformanceDiagnostics();
        })
        .catch(() => {});
    };

    if (typeof window.requestIdleCallback === "function") {
      idleHandle = window.requestIdleCallback(start, { timeout: 2000 });
    } else {
      fallbackTimer = window.setTimeout(start, 1500);
    }

    return () => {
      active = false;
      if (idleHandle !== null) window.cancelIdleCallback?.(idleHandle);
      if (fallbackTimer !== null) window.clearTimeout(fallbackTimer);
      cleanup?.();
    };
  }, [pathname]);

  useEffect(() => {
    if (!isProductionAnalyticsHost(window.location.hostname) || !id || !pathname || pathname.startsWith("/admin")) return undefined;

    window.dataLayer = window.dataLayer || [];
    window.gtag = window.gtag || function gtag() { window.dataLayer.push(arguments); };
    if (window.__vakilsiteGaConfigured !== id) {
      window.gtag("js", new Date());
      window.gtag("config", id);
      window.__vakilsiteGaConfigured = id;
    }

    if (!window.__vakilsiteNetworkSampleTracked) {
      const navigationEntry = window.performance?.getEntriesByType?.("navigation")?.[0];
      if (trackNetworkQualitySample(navigationEntry?.serverTiming, pathname)) {
        window.__vakilsiteNetworkSampleTracked = true;
      }
    }

    const interactionEvents = ["pointerdown", "keydown", "touchstart"];
    let idleTimer;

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
          const isContactAnchor = target.origin === window.location.origin && target.hash === "#contact";
          const isNavigatorIntakeAnchor = target.origin === window.location.origin
            && target.pathname === "/legal-navigator"
            && target.hash === "#request-follow-up";
          if (isContactAnchor || isNavigatorIntakeAnchor) {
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
    };
  }, [id, pathname]);

  if (!id || !pathname || pathname.startsWith("/admin")) return null;
  return null;
}
