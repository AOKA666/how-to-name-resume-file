# Site memory

<!-- site-memory/1 -->

What this site's agents (the engineer, its repairs, the designer and the maker) decided and learned, so a mistake fixed once stays fixed.
Every build, repair and design run reads it first. It is your file: edit, add or delete any line, and add sections of your own.
One line per entry: `- date · what — why: reason (from where)`.
An owner decision that relays your words reads `- date · intent — owner's words: "…" — examples, not rules: … — why: …`: your words kept verbatim, the intent in one sentence, and what you named only as an example.

## Owner decisions
_(none yet)_

## Never do
_(none yet)_

## Product decisions
- 2026-12-30 · Copy in content/*.json may contain inline markdown links ([label](target)). Any body text rendered into the page must go through the shared renderCopy() helper so the link becomes a real <a> anchor; plain {text} interpol — why: Post-launch finding: the home page showed the literal text "[resume file name generator](/resume-file-name-generator/)" because the generator body was rendered as a plain string instead of through renderCopy(). (from run_329fba03-87f)

## Open issues
_(none yet)_

## Lessons
- 2026-12-30 · The site's button system is one shared base rule plus three looks, all defined in app/globals.css: .ss-btn-primary/.rf-primary (crimson #b01f2e, white text), .rf-secondary (white, hairline #8d97a3 border), .rf-quiet (no  — why: Post-launch finding: the site had 4 button looks across 6 pages (a #b01f2e r0 primary, a #b01f2e r8 primary, a #ffffff r8 secondary, a #efefef r6 secondary), so pages looked inconsistent. Unifying on the shared base rule keeps one primary, one secondary and on (from run_329fba03-87f)
- 2026-12-30 · The site's button system is one shared base plus three looks in app/globals.css (primary crimson #b01f2e, secondary white with hairline border, quiet transparent+underlined); every button class on every page is named in  — why: A post-launch finding found 4 button looks across 6 pages: .rf-primary had no radius (its border-radius lived only on .ss-btn) and the contact submit button used nonexistent classes (ss-button/ss-button-primary), so the browser drew its default #efefef r6 styl (from run_329fba03-87f)
