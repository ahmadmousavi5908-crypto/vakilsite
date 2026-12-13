"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import SocialContactDockToggle from "./SocialContactDockToggle";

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

const DynamicSocialContactDock = dynamic(
  () => import("./SocialContactDock"),
  {
    ssr: false,
    loading: LoadingContactDock,
  },
);

export default function DeferredSocialContactDock() {
  const [activated, setActivated] = useState(false);

  if (activated) {
    return <DynamicSocialContactDock initialOpen />;
  }

  return (
    <div className="site-contact-launcher" dir="rtl" style={launcherStyle}>
      <SocialContactDockToggle onClick={() => setActivated(true)} />
    </div>
  );
}
