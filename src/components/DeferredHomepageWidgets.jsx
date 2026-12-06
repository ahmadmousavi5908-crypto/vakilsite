"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";

const ServiceFinder = dynamic(() => import("./ServiceFinder"), { ssr: false });
const RequestForm = dynamic(() => import("./RequestForm"), { ssr: false });

function DeferredWidget({ Component, componentProps = {}, rootMargin, minHeight }) {
  const containerRef = useRef(null);
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return undefined;

    if (typeof IntersectionObserver === "undefined") {
      const fallbackTimer = window.setTimeout(() => setIsReady(true), 0);
      return () => window.clearTimeout(fallbackTimer);
    }

    const observer = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) {
        setIsReady(true);
        observer.disconnect();
      }
    }, { rootMargin });

    observer.observe(container);
    return () => observer.disconnect();
  }, [rootMargin]);

  return (
    <div
      ref={containerRef}
      className="homepage-deferred-widget"
      style={{ minHeight }}
      aria-busy={!isReady}
    >
      {isReady ? (
        <Component {...componentProps} />
      ) : (
        <div className="homepage-deferred-widget__placeholder" aria-hidden="true" />
      )}
    </div>
  );
}

export function DeferredServiceFinder() {
  return (
    <DeferredWidget
      Component={ServiceFinder}
      rootMargin="350px 0px"
      minHeight="520px"
    />
  );
}

export function DeferredRequestForm({ services }) {
  return (
    <DeferredWidget
      Component={RequestForm}
      componentProps={{ services }}
      rootMargin="900px 0px"
      minHeight="540px"
    />
  );
}
