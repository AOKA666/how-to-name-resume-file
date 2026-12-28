import * as React from "react";
import { SiteHeader, SiteFooter } from "../site/SiteChrome";
import { ContentSections, renderInline } from "./ContentSections";
import ContactForm from "./ContactForm";
import type { NativeRouteProps } from "./registry";

/**
 * How to Name Resume File — Contact and Corrections.
 *
 * A visitor comes here to report a wrong format rule, suggest a naming
 * convention the tool does not know, or ask for a correction. So the contact
 * form sits right under the page's own name, with the approved sections
 * after it, and the last thing on the page is the way to reach the people
 * behind the tool.
 */
export default function ContactPage({ content, config }: NativeRouteProps) {
  return (
    <>
      <SiteHeader config={config} currentPath="/contact/" />
      <main id="main" className="ss-page">
        <div className="ss-legal-head">
          <h1 className="ss-page-title">{content.h1 ?? content.title}</h1>
          {content.heroText ? <p className="ss-lede">{renderInline(content.heroText)}</p> : null}
        </div>

        <section className="ss-section ss-contact-block" aria-label="Send a message">
          <ContactForm />
        </section>

        <ContentSections content={content} faqTitle="Before you write" bandIds={["what-happens-next"]} />
      </main>
      <SiteFooter config={config} />
    </>
  );
}
