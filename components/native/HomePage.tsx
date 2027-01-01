import * as React from "react";
import { HeroTool, Section, Closing, Faq } from "../Layout";
import { SiteHeader, SiteFooter } from "../site/SiteChrome";
import { ContentSection, ContentSections } from "./ContentSections";
import { ResumeNamingTool } from "./ResumeNamingTool";
import { uiStringsFor } from "../../lib/ui-strings";
import type { NativeRouteProps } from "./registry";
import type { PageContent, PageSection } from "../../lib/content";

type SectionShape = {
  id?: string;
  title?: string;
  body?: string;
  items?: { title?: string; body?: string }[];
  steps?: { title?: string; body?: string }[];
  table?: { caption?: string; columns?: string[]; rows?: { cells?: string[] }[] };
};

function findSection(
  content: PageContent,
  id: string
): SectionShape | undefined {
  return (content.sections ?? []).find((s) => s.id === id) as
    | SectionShape
    | undefined;
}

/**
 * The home page.
 *
 * The first screen is one compact headline line and the tool itself: nothing
 * above it. Below it the page answers the questions a job seeker asks in the
 * order they ask them — what the convention is, names they can copy, where
 * they are sending it, who names the file when the employer does, and where
 * the rule comes from.
 *
 * The "generator" section of the approved copy describes the tool that sits
 * directly above it, so it is rendered as the tool's own caption under the
 * card instead of a second section repeating it lower down.
 */
export function HomePage({ content, config }: NativeRouteProps) {
  const ui = uiStringsFor(config.language);
  const generator = findSection(content, "generator");
  const rest = (content.sections ?? []).filter(
    (s) => s.id !== "generator"
  ) as SectionShape[];

  return (
    <>
      <SiteHeader config={config} currentPath="/" />
      <HeroTool id="tool" title={content.h1}>
        <ResumeNamingTool uiStrings={ui} toolId="resume-file-name-generator" mode="personal" />
      </HeroTool>

      {generator ? (
        <Section
          id="generator"
          title={generator.title}
          className="ss-tool-caption"
        >
          {generator.body ? <p>{renderCopy(generator.body)}</p> : null}
          {generator.items?.length ? (
            <ul className="ss-item-list">
              {generator.items.map((item, index) => (
                <li key={index}>
                  {item.title ? <h3 className="ss-item-title">{item.title}</h3> : null}
                  {item.body ? <p>{renderCopy(item.body)}</p> : null}
                </li>
              ))}
            </ul>
          ) : null}
        </Section>
      ) : null}

      {rest.map((section) => (
        <ContentSection
          key={section.id ?? section.title}
          section={section}
          band={section.id === "examples"}
        />
      ))}

      {content.faq?.length ? (
        <Section id="faq" title="Questions people ask" band>
          <Faq items={content.faq ?? []} />
        </Section>
      ) : null}

      <Closing
        title="Name your resume file"
        line="Start from your first and last name and copy the file name that fits your application."
        action={
          <a className="ss-btn ss-btn-primary" href="#tool">
            Generate my file names
          </a>
        }
      />

      <SiteFooter config={config} />
    </>
  );
}

export default HomePage;


function renderCopy(value: string) {
  const text = String(value ?? "");
  const chunks = text.split(/(\*\*[^*]+\*\*|\[[^\]]+\]\([^)\s]+\))/g);
  return chunks.map((chunk, index) => {
    const bold = /^\*\*([^*]+)\*\*$/.exec(chunk);
    if (bold) return <strong key={index}>{bold[1]}</strong>;
    const link = /^\[([^\]]+)\]\(([^)\s]+)\)$/.exec(chunk);
    if (!link) return chunk;
    const label = link[1];
    const href = link[2];
    if (href.startsWith("https://")) {
      return <a key={index} href={href} data-prose-link="" rel="nofollow noopener" target="_blank">{label}</a>;
    }
    return <a key={index} href={href} data-prose-link="">{label}</a>;
  });
}

function renderGeneratorCopy(value: string) {
  const text = String(value ?? "");
  const target = "The resume file name generator sits on its own page if you want it away from this guide.";
  if (!text.includes(target)) return renderCopy(text);

  const parts = text.split(target);
  return parts.flatMap((part, index) => {
    const nodes: React.ReactNode[] = [];
    if (part) nodes.push(renderCopy(part));
    if (index < parts.length - 1) {
      nodes.push(
        <a key={`generator-link-${index}`} href="/resume-file-name-generator/" data-prose-link="">生成简历文件名</a>
      );
    }
    return nodes;
  });
}
