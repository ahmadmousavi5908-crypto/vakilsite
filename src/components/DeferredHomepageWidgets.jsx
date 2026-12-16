"use client";

import { useEffect, useRef, useState } from "react";

const loadServiceFinder = () => import("./ServiceFinder");
const loadRequestForm = () => import("./RequestForm");
const loadSocialLinks = () => import("./SocialLinksPublic");

function DeferredWidget({ loadComponent, componentProps = {}, rootMargin, minHeight, preloadOnIdle = false }) {
  const containerRef = useRef(null);
  const loadPromiseRef = useRef(null);
  const [Component, setComponent] = useState(null);
  const [loadError, setLoadError] = useState(false);

  useEffect(() => {
    let active = true;
    let observer = null;
    let idleCallbackId = null;
    let idleTimeoutId = null;
    const container = containerRef.current;
    if (!container) return () => { active = false; };

    const getLoadPromise = () => {
      if (!loadPromiseRef.current) {
        loadPromiseRef.current = Promise.resolve().then(loadComponent);
      }
      return loadPromiseRef.current;
    };

    const preload = () => {
      getLoadPromise().catch(() => {
        if (active) loadPromiseRef.current = null;
      });
    };

    const load = () => {
      getLoadPromise()
        .then((module) => {
          if (typeof module?.default !== "function") {
            throw new Error("Deferred component module has no default export.");
          }
          if (active) setComponent(() => module.default);
        })
        .catch(() => {
          if (active) setLoadError(true);
        });
    };

    if (preloadOnIdle) {
      if (typeof window.requestIdleCallback === "function") {
        idleCallbackId = window.requestIdleCallback(preload, { timeout: 3000 });
      } else {
        idleTimeoutId = window.setTimeout(preload, 2000);
      }
    }

    if (typeof IntersectionObserver === "undefined") {
      load();
    } else {
      observer = new IntersectionObserver((entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          observer.disconnect();
          load();
        }
      }, { rootMargin });
      observer.observe(container);
    }

    return () => {
      active = false;
      observer?.disconnect();
      if (idleCallbackId !== null && typeof window.cancelIdleCallback === "function") {
        window.cancelIdleCallback(idleCallbackId);
      }
      if (idleTimeoutId !== null) window.clearTimeout(idleTimeoutId);
    };
  }, [loadComponent, preloadOnIdle, rootMargin]);

  return (
    <div
      ref={containerRef}
      className="homepage-deferred-widget"
      style={{ minHeight }}
      aria-busy={!Component && !loadError}
    >
      {Component ? (
        <Component {...componentProps} />
      ) : loadError ? (
        <p role="status" style={{ margin: 0, padding: 16, color: "#657487", fontSize: 12, textAlign: "center" }}>
          بارگذاری این بخش انجام نشد. صفحه را تازه‌سازی کنید.
        </p>
      ) : (
        <div className="homepage-deferred-widget__placeholder" aria-hidden="true" />
      )}
    </div>
  );
}

export function DeferredServiceFinder() {
  return (
    <DeferredWidget
      loadComponent={loadServiceFinder}
      rootMargin="1200px 0px"
      minHeight="520px"
    />
  );
}

export function DeferredSocialLinks({ compact = false }) {
  return (
    <DeferredWidget
      loadComponent={loadSocialLinks}
      componentProps={{ compact }}
      rootMargin="2000px 0px"
      preloadOnIdle
      minHeight="136px"
    />
  );
}

export function DeferredRequestForm({ services }) {
  return (
    <DeferredWidget
      loadComponent={loadRequestForm}
      componentProps={{ services }}
      rootMargin="2400px 0px"
      preloadOnIdle
      minHeight="540px"
    />
  );
}
