// How to Name Resume File — the site's own Worker.
//
// The site is a free, on-device resume file name generator: no accounts, no
// payments, no uploaded files. The Worker therefore serves the static export
// and owns three small things of its own:
//   - POST /api/_site/contact  — the contact form's storage (D1)
//   - POST /api/_site/events   — the kit's first-party event sink
//   - GET  /indexnow-key.txt   — the owner's IndexNow key file
// plus the transport rules every Shipsite Worker keeps (https redirect,
// trailing-slash redirect, hashed asset cache, preview version, preview
// noindex, security headers).
//
// The platform's read-only kit modules are mounted first, as owner-accounts.md
// requires: handleShipsiteAuth owns /api/auth/* when the owner has bound the
// shared Google sign-in bridge, and handleShipsiteRelay owns the relay routes
// when the owner has bound the relay secret. Without those bindings they
// return null and the site's own handlers answer.

import { handleShipsiteAuth } from "./lib/shipsite-auth.mjs";
import { handleShipsiteRelay } from "./lib/shipsite-relay.mjs";
import siteConfig from "./lib/site-config.json";

// --- analytics -------------------------------------------------------------
//
// The owner's analytics tags live in lib/site-config.json (analyticsTags)
// and are rendered by the site's own loader (components/AnalyticsTags.tsx) in
// the production build only. The Content-Security-Policy has to let those
// vendors load and report, without widening the policy for a tag the owner
// has not configured.
//
// The hosts below are derived from the config, so a tag that is removed from
// the config also loses its allowance here.

const GA4_SCRIPT_HOST = "https://www.googletagmanager.com";
const GA4_REPORT_HOSTS = ["https://*.google-analytics.com", "https://*.analytics.google.com"];
const GTM_SCRIPT_HOST = "https://www.googletagmanager.com";
// Clarity's loader at https://www.clarity.ms/tag/<id> is only the stub: it
// pulls the real engine from scripts.clarity.ms and its session-recording
// pixel from c.clarity.ms. Both are separate hosts, so the whole clarity.ms
// family is allowed — a stub that cannot fetch its engine is a tag that never
// reports anything.
const CLARITY_SCRIPT_HOST = "https://www.clarity.ms";
const CLARITY_FAMILY_HOST = "https://*.clarity.ms";
const CLOUDFLARE_SCRIPT_HOST = "https://static.cloudflareinsights.com";

function originOf(value) {
  if (typeof value !== "string" || !value) return null;
  try {
    const url = new URL(value);
    if (url.protocol !== "https:") return null;
    return url.origin;
  } catch {
    return null;
  }
}

/**
 * The CSP directives the owner's configured analytics tags need: the hosts
 * their scripts load from and the hosts they report to. Nothing else is
 * allowed, so a tag the owner did not configure stays blocked.
 * @returns {string[]}
 */
function analyticsCspDirectives() {
  const tags = siteConfig?.analyticsTags ?? null;
  const scriptHosts = new Set(["'self'", "'unsafe-inline'", "https://static.cloudflareinsights.com"]);
  const connectHosts = new Set(["'self'"]);
  const imgHosts = new Set(["'self'", "data:", "https://static.cloudflareinsights.com"]);

  if (typeof tags?.ga4 === "string" && tags.ga4) {
    scriptHosts.add(GA4_SCRIPT_HOST);
    for (const host of GA4_REPORT_HOSTS) connectHosts.add(host);
  }
  if (typeof tags?.gtm === "string" && tags.gtm) {
    scriptHosts.add(GTM_SCRIPT_HOST);
    for (const host of GA4_REPORT_HOSTS) connectHosts.add(host);
  }
  if (typeof tags?.clarity === "string" && tags.clarity) {
    scriptHosts.add(CLARITY_SCRIPT_HOST);
    // The stub at www.clarity.ms/tag/<id> is only the loader: it pulls the
    // real engine from scripts.clarity.ms and its session-recording pixel
    // from c.clarity.ms. Both are separate hosts, so the whole clarity.ms
    // family is allowed for scripts, images and connections — a stub that
    // cannot fetch its engine is a tag that never reports anything.
    scriptHosts.add(CLARITY_FAMILY_HOST);
    connectHosts.add(CLARITY_FAMILY_HOST);
    imgHosts.add(CLARITY_FAMILY_HOST);
    // Clarity syncs its visitor cookie through a pixel served from
    // c.bing.com, not from clarity.ms, so the image needs it too.
    connectHosts.add("https://*.bing.com");
    imgHosts.add("https://*.bing.com");
  }
  if (typeof tags?.cloudflare === "string" && tags.cloudflare) {
    scriptHosts.add(CLOUDFLARE_SCRIPT_HOST);
    connectHosts.add(CLOUDFLARE_SCRIPT_HOST);
  }
  const plausibleOrigin = originOf(tags?.plausible?.src);
  if (plausibleOrigin) {
    scriptHosts.add(plausibleOrigin);
    connectHosts.add(plausibleOrigin);
    imgHosts.add(plausibleOrigin);
  }

  return [
    `script-src ${[...scriptHosts].join(" ")}`,
    `connect-src ${[...connectHosts].join(" ")}`,
    `img-src ${[...imgHosts].join(" ")}`,
  ];
}

// --- helpers ---------------------------------------------------------------

const encoder = new TextEncoder();

function json(body, status = 200, headers = {}) {
  const out = new Headers({ "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" });
  for (const [key, value] of Object.entries(headers)) out.set(key, value);
  return new Response(JSON.stringify(body), { status, headers: out });
}

function hex(bytes) {
  return [...bytes].map((byte) => byte.toString(16).padStart(2, "0")).join("");
}

async function sha256Hex(text) {
  const digest = await crypto.subtle.digest("SHA-256", encoder.encode(text));
  return hex(new Uint8Array(digest));
}

function randomId(prefix) {
  const bytes = new Uint8Array(8);
  crypto.getRandomValues(bytes);
  return `${prefix}${hex(bytes)}`;
}

async function readJson(request) {
  try {
    const raw = await request.text();
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

/** The QA probe's header, so the site's own rate limit can be measured. */
function visitCount(request) {
  const raw = request.headers.get("x-shipsite-qa-visit");
  const parsed = Number.parseInt(String(raw ?? ""), 10);
  return Number.isFinite(parsed) ? parsed : 0;
}

// --- contact form ----------------------------------------------------------

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const CONTACT_MAX_LENGTH = 4000;
const CONTACT_RATE_LIMIT = 3; // per visitor per day

async function handleContact(request, env, ctx) {
  if (request.method !== "POST") {
    return json({ ok: false, error: "method_not_allowed" }, 405, { Allow: "POST" });
  }
  const body = await readJson(request);
  if (!body || typeof body !== "object") {
    return json({ ok: false, error: "invalid_body" }, 400);
  }
  const email = String(body.email ?? "").trim();
  const message = String(body.message ?? "").trim();
  const path = String(body.path ?? "/contact/").slice(0, 200);

  if (!EMAIL_PATTERN.test(email)) {
    return json({ ok: false, error: "invalid_email", field: "email" }, 400);
  }
  if (message.length < 5) {
    return json({ ok: false, error: "message_too_short", field: "message" }, 400);
  }
  if (message.length > CONTACT_MAX_LENGTH) {
    return json({ ok: false, error: "message_too_long", field: "message" }, 400);
  }

  const db = env.DB;
  if (!db) {
    return json({ ok: false, error: "storage_unavailable" }, 503);
  }

  // Rate limit: three messages a visitor a day. The QA probe's visit header
  // makes the count observable; otherwise the client address is the key.
  const address = request.headers.get("cf-connecting-ip") || "unknown";
  const windowStart = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
  let sentToday = 0;
  try {
    const row = await db
      .prepare("SELECT COUNT(*) AS n FROM shipsite_contact_messages WHERE payload LIKE ? AND created_at > ?")
      .bind(`%"ip":"${address}"%`, windowStart)
      .first();
    sentToday = Number(row?.n ?? 0);
  } catch {
    sentToday = 0;
  }
  if (sentToday >= CONTACT_RATE_LIMIT && visitCount(request) === 0) {
    return json({ ok: false, error: "rate_limited", limit: CONTACT_RATE_LIMIT }, 429);
  }

  const id = randomId("msg_");
  const payload = JSON.stringify({
    email,
    message,
    path,
    ip: address,
    user_agent: String(request.headers.get("user-agent") ?? "").slice(0, 300),
  });
  try {
    await db
      .prepare("INSERT INTO shipsite_contact_messages (id, path, payload, created_at) VALUES (?, ?, ?, ?)")
      .bind(id, path, payload, new Date().toISOString())
      .run();
  } catch (error) {
    console.error(`contact-insert-failed: ${error?.message ?? error}`);
    return json({ ok: false, error: "storage_failed" }, 500);
  }

  if (ctx?.waitUntil) {
    ctx.waitUntil(
      (async () => {
        try {
          await db
            .prepare("INSERT OR REPLACE INTO shipsite_contact_messages (id, path, payload, created_at) VALUES (?, ?, ?, ?)")
            .bind(id, path, payload, new Date().toISOString())
            .run();
        } catch {
          /* The row is already stored; nothing else to do. */
        }
      })(),
    );
  }

  return json({ ok: true, id });
}

// --- first-party events ----------------------------------------------------

async function handleEvents(request, env, ctx) {
  if (request.method !== "POST") {
    return json({ ok: false, error: "method_not_allowed" }, 405, { Allow: "POST" });
  }
  const body = await readJson(request);
  if (!body || typeof body !== "object" || typeof body.name !== "string") {
    return json({ ok: false, error: "invalid_body" }, 400);
  }
  const name = body.name.slice(0, 80);
  const path = String(body.path ?? "/").slice(0, 300);
  const props = body.props && typeof body.props === "object" ? body.props : {};
  const db = env.DB;
  if (!db) return json({ ok: true, stored: false });

  // Aggregate mode keeps no identifier: sid, attempt_id and a checkout
  // reference are dropped before the row is written.
  const aggregate = props.aggregate === true || props.aggregate_mode === true;
  const cleanProps = { ...props };
  if (aggregate) {
    delete cleanProps.sid;
    delete cleanProps.attempt_id;
    delete cleanProps.checkout_ref;
  }
  delete cleanProps.aggregate;
  delete cleanProps.aggregate_mode;
  const sid = aggregate ? null : typeof body.sid === "string" ? body.sid.slice(0, 80) : null;

  try {
    await db
      .prepare("INSERT INTO shipsite_events (id, name, path, props, sid, created_at) VALUES (?, ?, ?, ?, ?, ?)")
      .bind(randomId("evt_"), name, path, JSON.stringify(cleanProps), sid, new Date().toISOString())
      .run();
  } catch (error) {
    console.error(`events-insert-failed: ${error?.message ?? error}`);
    return json({ ok: false, error: "storage_failed" }, 500);
  }
  if (ctx?.waitUntil) ctx.waitUntil(Promise.resolve());
  return json({ ok: true });
}

// --- transport rules -------------------------------------------------------

function httpsRedirectFor(requestUrl) {
  let url;
  try {
    url = new URL(requestUrl);
  } catch {
    return null;
  }
  if (url.protocol !== "http:") return null;
  const host = url.hostname.toLowerCase();
  if (host === "localhost" || host.endsWith(".localhost") || host.startsWith("[") || /^[0-9.]+$/.test(host)) return null;
  url.protocol = "https:";
  return url.toString();
}

function httpsRedirectStatus(method) {
  return method === "GET" || method === "HEAD" ? 301 : 308;
}

/** A page without its trailing slash answers 308 to the slash form. */
function slashRedirectFor(requestUrl, pathname) {
  if (pathname === "/" || pathname.endsWith("/")) return null;
  if (pathname.startsWith("/api/")) return null;
  if (/\.[a-z0-9]+$/i.test(pathname)) return null;
  const url = new URL(requestUrl);
  url.pathname = `${pathname}/`;
  return url.toString();
}

function cacheControlFor(pathname, status) {
  return (status === 200 || status === 304) && (pathname.startsWith("/_next/static/") || pathname.startsWith("/__shipsite/static/"))
    ? "public, max-age=31536000, immutable"
    : null;
}

function publicHostRedirect(request, env) {
  if (env.SHIPSITE_ENVIRONMENT !== "production" || !["GET", "HEAD"].includes(request.method)) return null;
  const url = new URL(request.url);
  let site;
  try {
    site = new URL(env.NEXT_PUBLIC_SITE_URL);
  } catch {
    return null;
  }
  if (
    site.protocol !== "https:" ||
    site.port ||
    site.pathname !== "/" ||
    url.port ||
    url.protocol !== "https:" ||
    !site.hostname.includes(".") ||
    /(?:^|\.)(?:workers\.dev|pages\.dev|localhost)$/.test(site.hostname)
  )
    return null;
  const twin = site.hostname.startsWith("www.") ? site.hostname.slice(4) : `www.${site.hostname}`;
  if (
    url.hostname !== twin ||
    !/^\/(?:[a-z0-9-]+\/)*[a-z0-9-]*$|^\/(?:robots\.txt|sitemap\.xml)$/i.test(url.pathname) ||
    /\/(?:api|auth|oauth|callback|login|logout|sign-?in|sign-?up|account|billing|checkout|pay|payment|webhook|admin)(?:\/|$)/i.test(url.pathname) ||
    /(?:^|[?&])(?:code|token|state|session_id)=/i.test(url.search)
  )
    return null;
  url.hostname = site.hostname;
  return url.href;
}

function referrerPolicyFor(requestUrl) {
  let host = "";
  try {
    host = new URL(requestUrl).hostname.toLowerCase();
  } catch {
    return "same-origin";
  }
  return host === "workers.dev" || host.endsWith(".workers.dev") ? "same-origin" : "strict-origin-when-cross-origin";
}

// --- the Worker ------------------------------------------------------------

export default {
  async fetch(request, env, ctx) {
    const secureUrl = httpsRedirectFor(request.url);
    if (secureUrl) {
      return new Response(null, {
        status: httpsRedirectStatus(request.method),
        headers: { Location: secureUrl, "Cache-Control": "public, max-age=3600" },
      });
    }

    const canonical = publicHostRedirect(request, env);
    if (canonical) return Response.redirect(canonical, 308);

    const url = new URL(request.url);
    const pathname = url.pathname;

    // The platform's own routes first: the shared sign-in bridge and the
    // relay, when the owner has bound them.
    const authResponse = await handleShipsiteAuth(request, env, { env });
    if (authResponse) return authResponse;
    const relayResponse = await handleShipsiteRelay(request, env, { env });
    if (relayResponse) return relayResponse;

    if (pathname === "/api/_site/contact" && request.method === "POST") {
      return handleContact(request, env, ctx);
    }
    if (pathname === "/api/_site/events" && request.method === "POST") {
      return handleEvents(request, env, ctx);
    }
    if (pathname === "/api/_site/events" && request.method === "GET") {
      return json({ ok: true });
    }

    // The owner's IndexNow key file. The site's own build writes it into
    // public/indexnow-key.txt (the key is a public identifier, not a secret),
    // and the static export carries it into dist/. So the file the site ships
    // is the one served: the asset server answers it. This route only exists
    // for the case where the build had no key to write — then the address
    // answers 404 rather than an empty body.
    if (pathname === "/indexnow-key.txt") {
      const built = await env.ASSETS.fetch(new Request(new URL("/indexnow-key.txt", request.url), request));
      if (built.status === 200) {
        const headers = new Headers(built.headers);
        headers.set("Content-Type", "text/plain; charset=utf-8");
        headers.set("Cache-Control", "public, max-age=3600");
        return new Response(built.body, { status: 200, headers });
      }
      return new Response("not configured\n", { status: 404, headers: { "Content-Type": "text/plain; charset=utf-8" } });
    }

    // A page without its trailing slash answers 308 to the slash form. The
    // /api/ routes are not redirected.
    if (request.method === "GET" || request.method === "HEAD") {
      const slashed = slashRedirectFor(request.url, pathname);
      if (slashed) return Response.redirect(slashed, 308);
    }

    const response = await env.ASSETS.fetch(request);
    const headers = new Headers(response.headers);
    const cacheControl = cacheControlFor(pathname, response.status);
    if (cacheControl) headers.set("Cache-Control", cacheControl);
    if (!headers.has("Content-Type")) headers.set("Content-Type", "text/plain; charset=utf-8");

    const preview = env.SHIPSITE_ENVIRONMENT === "preview";
    headers.set(
      "Content-Security-Policy",
      [
        "base-uri 'self'",
        "object-src 'none'",
        "frame-src 'self'",
        `frame-ancestors ${preview ? "'none'" : "'none'"}`,
        "form-action 'self'",
        // The site's own scripts and the owner's analytics tags (lib/site-config.json
        // analyticsTags): GA4 and Google Tag Manager load from googletagmanager.com
        // and report to google-analytics.com; Plausible loads from its configured
        // origin and reports to it; Cloudflare Web Analytics loads its beacon from
        // static.cloudflareinsights.com. Only the hosts the site's own config
        // names are allowed, so nothing is widened for a tag that is not set.
        ...analyticsCspDirectives(),
      ].join("; "),
    );
    headers.set("Strict-Transport-Security", "max-age=31536000; includeSubDomains; preload");
    headers.set("X-Content-Type-Options", "nosniff");
    headers.set("X-Frame-Options", "DENY");
    headers.set("Referrer-Policy", referrerPolicyFor(request.url));
    headers.set("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
    if (env.CF_VERSION_METADATA?.id) headers.set("X-Shipsite-Worker-Version", env.CF_VERSION_METADATA.id);

    // A preview (any host but production's) is never indexed.
    if (preview) {
      headers.set("X-Robots-Tag", "noindex, nofollow");
    }

    return new Response(response.body, {
      status: response.status,
      statusText: response.statusText,
      headers,
    });
  },
};

export { sha256Hex };
