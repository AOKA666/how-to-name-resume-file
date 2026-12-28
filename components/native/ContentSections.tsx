import * as React from "react";
import Link from "next/link";
import { Section, Cards, Faq } from "../Layout";
import type { PageContent } from "../../lib/content";

/**
 * Renders a page's approved sections in the order content/<page>.json lists
 * them. Every page composes from these, so one section reads the same way on
 * every page of the site.
 */

export type SectionRow = { cells: string[] };

type SectionShape = {
  id?: string;
  title?: string;
  body?: string;
  items?: { title?: string; body?: string }[];
  steps?: { title?: string; body?: string }[];
  table?: {
    caption?: string;
    columns?: string[];
    rows?: { cells?: string[] }[];
  };
};

function prose(text: string): React.ReactNode[] {
  return text
    .split(/\n{2,}/)
    .map((block) => block.trim())
    .filter(Boolean)
    .map((block, index) => <p key={index}>{renderInline(block)}</p>);
}

const LINK = /\[([^\]]+)\]\(([^)]+)\)/g;
const BOLD = /\*\*([^*]+)\*\*/g;

/** The copy carries markdown links and bold; they become real markup inside the page. */
export function renderInline(text: string): React.ReactNode {
  const parts: React.ReactNode[] = [];
  let last = 0;
  for (const match of text.matchAll(LINK)) {
    if (match.index > last) parts.push(renderBold(text.slice(last, match.index)));
    const href = match[2];
    parts.push(
      href.startsWith("/") ? (
        <Link key={match.index} href={href}>
          {match[1]}
        </Link>
      ) : (
        <a key={match.index} href={href} target="_blank" rel="noreferrer noopener">
          {match[1]}
        </a>
      )
    );
    last = match.index + match[0].length;
  }
  if (last < text.length) parts.push(renderBold(text.slice(last)));
  return parts.length ? parts : text;
}

/** Bold runs inside the frozen copy become <strong>. */
function renderBold(text: string): React.ReactNode {
  const parts: React.ReactNode[] = [];
  let last = 0;
  for (const match of text.matchAll(BOLD)) {
    if (match.index > last) parts.push(text.slice(last, match.index));
    parts.push(<strong key={match.index}>{match[1]}</strong>);
    last = match.index + match[0].length;
  }
  if (last < text.length) parts.push(text.slice(last));
  return parts.length ? parts : text;
}

/** A table the page owns; it scrolls inside its own frame on a phone. */
export function ContentTable({
  caption,
  columns,
  rows
}: {
  caption?: string;
  columns?: string[];
  rows?: { cells?: string[] }[];
}) {
  if (!columns?.length || !rows?.length) return null;
  return (
    <div className="ss-scroll">
      <table className="ss-table">
        {caption ? <caption>{caption}</caption> : null}
        <thead>
          <tr>
            {columns.map((column) => (
              <th key={column} scope="col">
                {column}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, index) => (
            <tr key={index}>
              {(row.cells ?? []).map((cell, cellIndex) =>
                cellIndex === 0 ? (
                  <th key={cellIndex} scope="row">
                    {renderInline(cell)}
                  </th>
                ) : (
                  <td key={cellIndex}>{renderInline(cell)}</td>
                )
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/**
 * One approved section: its heading, its body, its items or steps, and its
 * table, in the order the copy lists them.
 */
export function ContentSection({ section, band }: { section: SectionShape; band?: boolean }) {
  const items = section.items ?? [];
  const steps = section.steps ?? [];
  return (
    <Section
      id={section.id}
      title={section.title}
      band={band}
      lead={section.body ? undefined : undefined}
      className="ss-content-section"
    >
      {section.body ? prose(section.body) : null}
      {items.length ? (
        <ul className="ss-item-list">
          {items.map((item, index) => (
            <li key={index}>
              {item.title ? <h3 className="ss-item-title">{item.title}</h3> : null}
              {item.body ? prose(item.body) : null}
            </li>
          ))}
        </ul>
      ) : null}
      {steps.length ? (
        <ol className="ss-step-list">
          {steps.map((step, index) => (
            <li key={index}>
              {step.title ? <h3 className="ss-item-title">{step.title}</h3> : null}
              {step.body ? prose(step.body) : null}
            </li>
          ))}
        </ol>
      ) : null}
      {section.table ? (
        <ContentTable
          caption={section.table.caption}
          columns={section.table.columns}
          rows={section.table.rows}
        />
      ) : null}
    </Section>
  );
}

/**
 * The page's sections, in the approved order, plus its FAQ at the end.
 * The page decides which section carries a band; the order never changes.
 */
export function ContentSections({
  content,
  faqTitle = "Questions people ask",
  bandIds = []
}: {
  content: PageContent;
  faqTitle?: string;
  bandIds?: string[];
}) {
  const sections = (content.sections ?? []) as SectionShape[];
  return (
    <>
      {sections.map((section) => (
        <ContentSection key={section.id ?? section.title} section={section} band={bandIds.includes(section.id ?? "")} />
      ))}
      {content.faq?.length ? (
        <Section id="faq" title={faqTitle} band>
          <Faq items={content.faq} />
        </Section>
      ) : null}
    </>
  );
}

export { Cards };
