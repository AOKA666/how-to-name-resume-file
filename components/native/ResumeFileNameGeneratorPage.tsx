import * as React from "react";
import { HeroTool, Section, Closing, Faq, Points } from "../Layout";
import { SiteHeader, SiteFooter } from "../site/SiteChrome";
import { ResumeNamingTool } from "./ResumeNamingTool";
import { uiStringsFor } from "../../lib/ui-strings";
import type { NativeRouteProps } from "./registry";
import type { PageContent, PageSection } from "../../lib/content";

/**
 * The tool's own page.
 *
 * This page's visitor came to produce a file name, so the generator fills the
 * first screen. Below it the page answers the questions that follow a name:
 * how the name is built, what the result looks like in real cases, and where
 * the tool stops. The page ends back at the tool.
 */

function sectionById(content: PageContent, id: string): PageSection | undefined {
  return content.sections?.find((section) => section.id === id);
}

export function ResumeFileNameGeneratorPage({ content, config }: NativeRouteProps) {
  const ui = uiStringsFor(config.language);
  const tool = sectionById(content, "tool");
  const how = sectionById(content, "how-it-works");
  const examples = sectionById(content, "examples");
  const limits = sectionById(content, "limitations");

  return (
    <>
      <SiteHeader config={config} currentPath="/resume-file-name-generator/" />

      <HeroTool id="tool" title={content.h1}>
        <ResumeNamingTool uiStrings={ui} toolId="resume-file-name-generator" mode="personal" />
      </HeroTool>

      {tool ? (
        <Section id={tool.id} title={tool.title} lead={tool.body} band>
          <Points
            items={(tool.items ?? []).map((item, index) => ({
              key: `${tool.id}-${index}`,
              title: item.title,
              text: item.body
            }))}
          />
        </Section>
      ) : null}

      {how ? (
        <Section id={how.id} title={how.title} lead={how.body}>
          <ol className="rf-steps">
            {(how.steps ?? []).map((step, index) => (
              <li key={`${how.id}-${index}`} className="rf-step">
                <h3 className="rf-step-title">{step.title}</h3>
                <p className="rf-step-body">{renderCopy(step.body)}</p>
              </li>
            ))}
          </ol>
        </Section>
      ) : null}

      {examples ? (
        <Section id={examples.id} title={examples.title} lead={examples.body}>
          {examples.table ? (
            <div className="ss-scroll">
              <table className="rf-examples">
                <caption className="rf-examples-caption">{examples.table.caption}</caption>
                <thead>
                  <tr>
                    {examples.table.columns.map((column) => (
                      <th key={column} scope="col">
                        {column}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {examples.table.rows.map((row, index) => (
                    <tr key={row.recordKey ?? index}>
                      {row.cells.map((cell, cellIndex) =>
                        cellIndex === 1 ? (
                          <td key={cellIndex} className="rf-examples-file">
                            <code>{cell}</code>
                          </td>
                        ) : (
                          <td key={cellIndex}>{cell}</td>
                        )
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : null}
        </Section>
      ) : null}

      {limits ? (
        <Section id={limits.id} title={limits.title} lead={limits.body} band>
          <Points
            items={(limits.items ?? []).map((item, index) => ({
              key: `${limits.id}-${index}`,
              title: item.title,
              text: item.body
            }))}
          />
        </Section>
      ) : null}

      {content.faq?.length ? (
        <Section id="faq" title="Questions people ask">
          <Faq items={content.faq.map((entry, index) => ({ key: `faq-${index}`, question: entry.question, answer: entry.answer }))} />
        </Section>
      ) : null}

      <Closing
        title="Name your resume file"
        line="Type your first and last name, and copy the file name that fits your application."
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

export default ResumeFileNameGeneratorPage;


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
