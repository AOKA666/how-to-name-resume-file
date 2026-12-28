import * as React from "react";
import { SiteHeader, SiteFooter } from "../site/SiteChrome";
import { ContentSections, renderInline } from "./ContentSections";
import type { NativeRouteProps } from "./registry";

/**
 * How to Name Resume File — Terms of Service.
 *
 * Written as the plain terms of a free, browser-only naming tool: what the
 * site offers, what it does not promise, and where liability ends.
 */
export default function TermsPage({ content, config }: NativeRouteProps) {
  return (
    <>
      <SiteHeader config={config} currentPath="/terms/" />
      <main id="main" className="ss-page">
        <div className="ss-legal-head">
          <h1 className="ss-page-title">{content.h1 ?? content.title}</h1>
          {content.heroText ? <p className="ss-lede">{renderInline(content.heroText)}</p> : null}
        </div>
        <ContentSections content={content} faqTitle="Terms questions" bandIds={["limits-of-liability"]} />
      </main>
      <SiteFooter config={config} />
    </>
  );
}
