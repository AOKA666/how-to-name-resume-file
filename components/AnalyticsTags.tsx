"use client";

// The owner's analytics tags, rendered by the site's own code.
//
// The preview never loads a vendor tag: the measurement there would count the
// team's own visits and pollute the owner's numbers. Only the production
// build loads a tag, and only the ones lib/site-config.json configures
// (analyticsTags). An unconfigured tag is simply absent.
//
// Every tag is appended as a real <script> element from an effect, so the
// browser applies its own CSP to the vendor's file and each vendor's
// bootstrap runs as ordinary code, never as script text. A tag that is
// already in the head is left alone, so a re-render never loads it twice.

import { useEffect } from "react";

/** The tag set lib/site-config.json carries (analyticsTags). */
export type AnalyticsTagConfig = {
  ga4?: string | null;
  gtm?: string | null;
  clarity?: string | null;
  cloudflare?: string | null;
  plausible?: { src?: string | null; domain?: string | null } | null;
} | null | undefined;

type TagWindow = Window & {
  dataLayer?: unknown[];
  gtag?: (...args: unknown[]) => void;
  clarity?: ((...args: unknown[]) => void) & { q?: unknown[] };
};

// Every script this file creates carries the marker, so the same tag is
// never appended twice.
const MARKER = "data-shipsite-analytics";

function alreadyLoaded(marker: string): boolean {
  return !!document.head.querySelector(`script[${MARKER}="${marker}"]`);
}

function appendScript(marker: string, src: string, attributes: Record<string, string>): void {
  if (alreadyLoaded(marker)) return;
  const script = document.createElement("script");
  script.src = src;
  script.async = true;
  script.setAttribute(MARKER, marker);
  for (const [name, value] of Object.entries(attributes)) script.setAttribute(name, value);
  document.head.appendChild(script);
}

// Google Analytics 4: the global snippet, then the loader.
function loadGa4(w: TagWindow, id: string): void {
  w.dataLayer = w.dataLayer || [];
  w.gtag =
    w.gtag ||
    function gtag() {
      w.dataLayer?.push(arguments);
    };
  w.gtag("js", new Date());
  w.gtag("config", id);
  appendScript("ga4", `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(id)}`, {});
}

// Google Tag Manager: the container's data layer event, then the loader.
function loadGtm(w: TagWindow, id: string): void {
  w.dataLayer = w.dataLayer || [];
  w.dataLayer.push({ "gtm.start": Date.now(), event: "gtm.js" });
  appendScript("gtm", `https://www.googletagmanager.com/gtm.js?id=${encodeURIComponent(id)}`, {});
}

// Microsoft Clarity: the queue stub, then the loader.
function loadClarity(w: TagWindow, id: string): void {
  if (!w.clarity) {
    w.clarity = function clarity() {
      const target = w.clarity as { q?: unknown[] };
      target.q = target.q || [];
      target.q.push(arguments);
    };
  }
  appendScript("clarity", `https://www.clarity.ms/tag/${encodeURIComponent(id)}`, {});
}

// Cloudflare Web Analytics: the beacon with its token.
function loadCloudflare(token: string): void {
  appendScript("cloudflare", "https://static.cloudflareinsights.com/beacon.min.js", {
    "data-cf-beacon": JSON.stringify({ token }),
  });
}

// Plausible: the script the owner configured, with the domain it reports
// for. An address that is not https is skipped rather than loaded.
function loadPlausible(plausible: { src?: string | null; domain?: string | null }): void {
  const src = plausible.src;
  const domain = plausible.domain;
  if (typeof src !== "string" || !src) return;
  try {
    const url = new URL(src);
    if (url.protocol !== "https:") return;
  } catch {
    return;
  }
  appendScript("plausible", src, typeof domain === "string" && domain ? { "data-domain": domain } : {});
}

export function AnalyticsTags({ tags }: { tags: AnalyticsTagConfig }) {
  useEffect(() => {
    if (process.env.NEXT_PUBLIC_BUILD_ENV !== "production") return;
    if (!tags) return;
    const w = window as TagWindow;
    if (typeof tags.ga4 === "string" && tags.ga4) loadGa4(w, tags.ga4);
    if (typeof tags.gtm === "string" && tags.gtm) loadGtm(w, tags.gtm);
    if (typeof tags.clarity === "string" && tags.clarity) loadClarity(w, tags.clarity);
    if (typeof tags.cloudflare === "string" && tags.cloudflare) loadCloudflare(tags.cloudflare);
    if (tags.plausible) loadPlausible(tags.plausible);
  }, [tags]);

  return null;
}

export default AnalyticsTags;
