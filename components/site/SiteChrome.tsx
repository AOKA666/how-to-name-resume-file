"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Header, Footer } from "../Layout";
import type { SiteConfig } from "../../lib/site-config";

/**
 * The site's header and footer.
 *
 * One desktop row: the brand on the left, the nav grouped close together in the
 * middle, and the account area on the right. On a narrow phone the links fold
 * into the kit's drawer, so the brand, the drawer and the account area are all
 * that sit on the row.
 */

function currentFor(pathname: string | null, href: string): "page" | undefined {
  if (!pathname) return undefined;
  const here = pathname.replace(/\/+$/, "") || "/";
  const there = href.replace(/\/+$/, "") || "/";
  if (here === there) return "page";
  return undefined;
}

export function SiteHeader({
  config,
  currentPath,
}: {
  config: SiteConfig;
  currentPath?: string;
}) {
  const pathname = usePathname();
  const here = currentPath ?? pathname ?? "/";
  const nav = config.nav ?? [];

  const brand = (
    <Link href="/" className="ss-brand" aria-label={config.title}>
      {config.brandLogo ? (
        <img className="ss-brand-mark" src={config.brandLogo} alt="" width={30} height={30} />
      ) : null}
      <span className="ss-brand-name">{config.title}</span>
    </Link>
  );

  const links = nav.map((item) => (
    <Link
      key={item.href}
      href={item.href}
      className="ss-nav-link"
      aria-current={currentFor(here, item.href)}
    >
      {item.label}
    </Link>
  ));

  return (
    <Header
      brand={brand}
      links={links}
      actions={<AccountSlot />}
      menuLabel="Menu"
      className="ss-site-header"
    />
  );
}

/**
 * The account area is mounted by the platform's own component when the site
 * has accounts; this site signs nobody in, so the slot stays empty rather than
 * drawing a sign-in button that leads nowhere.
 */
function AccountSlot() {
  return null;
}

export function SiteFooter({ config }: { config: SiteConfig }) {
  const groups = config.footerGroups ?? [];
  return (
    <Footer
      className="ss-site-footer"
      smallprint={
        <>
          {config.footerNote ? <p className="ss-footer-note">{config.footerNote}</p> : null}
          <p className="ss-footer-legal">
            <Link href="/privacy/">Privacy</Link>
            <Link href="/terms/">Terms</Link>
            <Link href="/cookies/">Cookies</Link>
            <Link href="/contact/">Contact</Link>
          </p>
        </>
      }
    >
      {groups.map((group) => (
        <nav key={group.title} className="ss-footer-group" aria-label={group.title}>
          <h2 className="ss-footer-group-title">{group.title}</h2>
          <ul className="ss-footer-list">
            {group.links.map((link) => (
              <li key={link.href}>
                <Link href={link.href}>{link.label}</Link>
              </li>
            ))}
          </ul>
        </nav>
      ))}
    </Footer>
  );
}

export default SiteHeader;
