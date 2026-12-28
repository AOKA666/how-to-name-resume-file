import * as React from "react";
import { SiteHeader, SiteFooter } from "../site/SiteChrome";
import { ContentSections, renderInline } from "./ContentSections";
import type { NativeRouteProps } from "./registry";

/**
 * How to Name Resume File — Cookies.
 *
 * Short, factual page: which cookies this site sets, what each one does, and
 * how a visitor turns them off. The sections keep the approved order.
 */
export default function CookiesPage({ content, config }: NativeRouteProps) {
  return (
    <>
      <SiteHeader config={config} currentPath="/cookies/" />
      <main id="main" className="ss-page">
        <div className="ss-legal-head">
          <h1 className="ss-page-title">{content.h1 ?? content.title}</h1>
          {content.heroText ? <p className="ss-lede">{renderInline(content.heroText)}</p> : null}
        </div>
        <ContentSections content={content} faqTitle="Cookie questions" bandIds={["cookies-this-site-sets"]} />
      </main>
      <SiteFooter config={config} />
    </>
  );
}
