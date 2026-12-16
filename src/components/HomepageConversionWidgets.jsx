"use client";

import dynamic from "next/dynamic";

const RequestForm = dynamic(() => import("./RequestForm"), {
  loading: () => (
    <div className="homepage-deferred-widget" style={{ minHeight: "540px" }} aria-busy="true">
      <div className="homepage-deferred-widget__placeholder" />
    </div>
  ),
});

const SocialLinksPublic = dynamic(() => import("./SocialLinksPublic"), {
  loading: () => (
    <div className="footer-channel-groups" style={{ minHeight: "136px" }} aria-busy="true">
      <div className="homepage-deferred-widget__placeholder" />
    </div>
  ),
});

export function HomepageRequestForm({ services }) {
  return <RequestForm services={services} />;
}

export function HomepageFooterContacts() {
  return <SocialLinksPublic compact />;
}
