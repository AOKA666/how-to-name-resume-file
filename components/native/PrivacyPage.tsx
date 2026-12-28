import * as React from "react";
import { SiteHeader, SiteFooter } from "../site/SiteChrome";
import { ContentSections, renderInline } from "./ContentSections";
import type { NativeRouteProps } from "./registry";

/**
 * How to Name Resume File — Privacy Policy.
 *
 * The page a reader lands on from a footer link or a search result, so it
 * opens with the policy's own name and the sections in the approved order.
 * Its one job: say plainly what this site does with a visitor's data, which
 * for a browser-only tool is very little.
 */
export default function PrivacyPage({ content, config }: NativeRouteProps) {
  return (
    <>
      <SiteHeader config={config} currentPath="/privacy/" />
      <main id="main" className="ss-page">
        <div className="ss-legal-head">
          <h1 className="ss-page-title">{content.h1 ?? content.title}</h1>
          {content.heroText ? <p className="ss-lede">{renderInline(content.heroText)}</p> : null}
        </div>
        <ContentSections content={content} faqTitle="Privacy questions" bandIds={["your-files"]} />
      </main>
      <SiteFooter config={config} />
    </>
  );
}
