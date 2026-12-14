"use client";

import { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import SocialContactDockToggle from "./SocialContactDockToggle";
import { loadPublicSocialLinks } from "../lib/public-social-links-client.mjs";

const loadSocialContactDock = () => import("./SocialContactDock");

const launcherStyle = {
  position: "fixed",
  right: "max(12px, env(safe-area-inset-right))",
  bottom: "max(12px, env(safe-area-inset-bottom))",
  zIndex: 1040,
  display: "block",
  visibility: "visible",
  opacity: 1,
  pointerEvents: "auto",
  isolation: "isolate",
};

function LoadingContactDock() {
  return (
    <div className="site-contact-launcher" dir="rtl" style={launcherStyle}>
      <SocialContactDockToggle disabled />
    </div>
  );
}

const DynamicSocialContactDock = dynamic(loadSocialContactDock, {
  ssr: false,
  loading: LoadingContactDock,
});

function preloadContactData() {
  loadPublicSocialLinks().catch(() => {});
}

function preloadContactDock() {
  loadSocialContactDock().catch(() => {});
  preloadContactData();
}

export default function DeferredSocialContactDock() {
  const [activated, setActivated] = useState(false);
  const launcherRef = useRef(null);

  useEffect(() => {
    const launcher = launcherRef.current;
    let cancelled = false;
    let dockPreloaded = false;
    let dataPreloaded = false;
    let idleCallbackId = null;
    let idleTimeoutId = null;

    const preloadData = () => {
      if (cancelled || dataPreloaded) return;
      dataPreloaded = true;
      preloadContactData();
    };

    const preload = () => {
      if (cancelled) return;
      if (!dockPreloaded) {
        dockPreloaded = true;
        loadSocialContactDock().catch(() => {});
      }
      preloadData();
    };

    const scheduleIdleDataPreload = () => {
      if (cancelled || dataPreloaded) return;
      if (typeof window.requestIdleCallback === "function") {
        idleCallbackId = window.requestIdleCallback(preloadData, { timeout: 2000 });
      } else {
        idleTimeoutId = window.setTimeout(preloadData, 1000);
      }
    };

    if (document.readyState === "complete") {
      scheduleIdleDataPreload();
    } else {
      window.addEventListener("load", scheduleIdleDataPreload, { once: true });
    }

    launcher?.addEventListener("pointerenter", preload, { once: true });
    launcher?.addEventListener("focusin", preload, { once: true });
    launcher?.addEventListener("touchstart", preload, { once: true, passive: true });

    return () => {
      cancelled = true;
      window.removeEventListener("load", scheduleIdleDataPreload);
      if (idleCallbackId !== null && typeof window.cancelIdleCallback === "function") {
        window.cancelIdleCallback(idleCallbackId);
      }
      if (idleTimeoutId !== null) window.clearTimeout(idleTimeoutId);
      launcher?.removeEventListener("pointerenter", preload);
      launcher?.removeEventListener("focusin", preload);
      launcher?.removeEventListener("touchstart", preload);
    };
  }, []);

  if (activated) {
    return <DynamicSocialContactDock initialOpen />;
  }

  return (
    <div ref={launcherRef} className="site-contact-launcher" dir="rtl" style={launcherStyle}>
      <SocialContactDockToggle onClick={() => setActivated(true)} />
    </div>
  );
}
