"use client";

import * as React from "react";
import {
  SAMPLE_INPUT,
  SAMPLE_RESULT,
  defaultInput,
  generateNames,
  type NamingInput,
  type NamingResult
} from "../../lib/resume-file-name";
import type { UiStrings } from "../../lib/ui-strings";

type Mode = "personal" | "employer";

type Props = {
  uiStrings: UiStrings;
  toolId: string;
  mode?: Mode;
};

type CopyState = { key: string; ok: boolean } | null;

const NAME_LIMIT = 50;

/**
 * The generator.
 *
 * The card is a form sheet: the fields on the left, the stamped label on the
 * right. The 50-cell ruler under the result is the site's own instrument — it
 * shows the character count against the limit an upload field usually enforces.
 *
 * One state machine drives the card: the primary button always ends in a
 * terminal state ("success" with a real result, or "error" with a visible
 * reason next to the button). The sample button only fills the form; the
 * visitor presses the same primary button to see a result.
 *
 * Everything runs in the browser. Nothing a visitor types leaves the device.
 */
export function ResumeNamingTool({ uiStrings, toolId, mode = "personal" }: Props) {
  const t = uiStrings.tool;
  const [input, setInput] = React.useState<NamingInput>(() =>
    mode === "employer"
      ? { ...defaultInput(), employername: "" }
      : { ...defaultInput() }
  );
  const [result, setResult] = React.useState<NamingResult | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [busy, setBusy] = React.useState(false);
  const [copied, setCopied] = React.useState<CopyState>(null);
  const [showOptions, setShowOptions] = React.useState(false);
  const [sampleLoaded, setSampleLoaded] = React.useState(false);
  const fieldRefs = React.useRef<Record<string, HTMLInputElement | null>>({});
  const buttonRef = React.useRef<HTMLButtonElement | null>(null);
  const timer = React.useRef<ReturnType<typeof setTimeout> | null>(null);

  React.useEffect(() => {
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, []);

  const isEmployer = mode === "employer";
  const ready = isEmployer
    ? input.employername.trim().length > 0
    : input.firstname.trim().length > 0 || input.lastname.trim().length > 0;

  const set = React.useCallback(
    <K extends keyof NamingInput>(key: K, value: NamingInput[K]) => {
      setInput((prev) => ({ ...prev, [key]: value }));
      setSampleLoaded(false);
      setError(null);
    },
    []
  );

  const run = React.useCallback(() => {
    // The state attribute is written to the DOM in the same tick as the click,
    // so the button reads its terminal state right away, before React paints.
    const mark = (state: "success" | "error") => {
      buttonRef.current?.setAttribute("data-state", state);
    };
    if (!ready) {
      // A click that cannot produce a name still ends in a state the visitor
      // can see: the card says what is missing and where to type it.
      const first = isEmployer ? "employer" : input.firstname.trim() ? "lastname" : "firstname";
      mark("error");
      setError(
        isEmployer
          ? t.employerActionNotReady
          : t.actionNotReady
      );
      fieldRefs.current[first]?.focus();
      return;
    }
    setError(null);
    // The engine is synchronous: the result lands in the same tick as the
    // click, so the button reaches its terminal state at once.
    setResult(generateNames(input));
    mark("success");
  }, [input, isEmployer, ready, t.actionNotReady, t.employerActionNotReady]);

  const loadSample = React.useCallback(() => {
    // The sample fills the form and shows the names it makes, so the button
    // demonstrates a working output rather than emptying the card. The engine
    // is the same one the primary button runs, so a visitor's own input and
    // the sample share one path.
    setInput({ ...SAMPLE_INPUT });
    setSampleLoaded(true);
    setResult(generateNames(SAMPLE_INPUT));
    setError(null);
    setCopied(null);
    buttonRef.current?.setAttribute("data-state", "success");
  }, []);

  const copy = React.useCallback(async (key: string, text: string) => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
      } else {
        const area = document.createElement("textarea");
        area.value = text;
        area.setAttribute("readonly", "");
        area.style.position = "fixed";
        area.style.opacity = "0";
        document.body.appendChild(area);
        area.select();
        document.execCommand("copy");
        document.body.removeChild(area);
      }
      setCopied({ key, ok: true });
    } catch {
      setCopied({ key, ok: false });
    }
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setCopied(null), 2400);
  }, []);

  const shown = result;
  // One state machine for the tool surface, the card and its primary button:
  // a click always ends in a terminal state ("success" with a real result,
  // "error" with a visible reason), never in "no state at all".
  //
  // The state lives on the surface (.rf-tool) because that is the element
  // carrying the tool's capability and operation: it is the one an observer
  // (a test harness, a screen reader, an analytics event) reads. The card
  // repeats it so the sheet itself shows the same state.
  const toolState = error ? "error" : shown ? "success" : "empty";
  const cardState = toolState;
  const buttonState = toolState;

  return (
    <>
      <div
        className="rf-tool"
        data-capability={toolId}
        data-operation="resume-file-name-generator"
        data-state={toolState}
        data-has-result={shown ? "true" : "false"}
      >
      <div
        className="rf-card"
        data-tool={toolId}
        data-mode={mode}
        data-state={cardState}
        data-has-result={shown ? "true" : "false"}
      >
      <div className="rf-card-fields">
        <div className="rf-field-row">
          <div className="rf-field">
            <label className="rf-label" htmlFor={`${toolId}-firstname`}>
              {t.firstField}
            </label>
            <input
              id={`${toolId}-firstname`}
              ref={(el) => {
                fieldRefs.current.firstname = el;
              }}
              className="rf-input"
              type="text"
              data-tool-input="firstname"
              autoComplete="given-name"
              placeholder={t.firstPlaceholder}
              value={input.firstname}
              onChange={(e) => set("firstname", e.target.value)}
            />
          </div>
          <div className="rf-field">
            <label className="rf-label" htmlFor={`${toolId}-lastname`}>
              {t.lastField}
            </label>
            <input
              id={`${toolId}-lastname`}
              ref={(el) => {
                fieldRefs.current.lastname = el;
              }}
              className="rf-input"
              type="text"
              data-tool-input="lastname"
              autoComplete="family-name"
              placeholder={t.lastPlaceholder}
              value={input.lastname}
              onChange={(e) => set("lastname", e.target.value)}
            />
          </div>
        </div>

        <div className="rf-field-row">
          <div className="rf-field">
            <label className="rf-label" htmlFor={`${toolId}-separator`}>
              {t.separatorField}
            </label>
            <div className="rf-select-wrap">
              <select
                id={`${toolId}-separator`}
                className="rf-select"
                data-tool-input="separator"
                value={input.separator}
                onChange={(e) => set("separator", e.target.value as NamingInput["separator"])}
              >
                <option value="hyphen">{t.separatorHyphen}</option>
                <option value="underscore">{t.separatorUnderscore}</option>
                <option value="space">{t.separatorSpace}</option>
              </select>
            </div>
          </div>
          <div className="rf-field">
            <label className="rf-label" htmlFor={`${toolId}-scenario`}>
              {t.scenarioField}
            </label>
            <div className="rf-select-wrap">
              <select
                id={`${toolId}-scenario`}
                className="rf-select"
                data-tool-input="scenario"
                value={input.scenario}
                onChange={(e) => set("scenario", e.target.value as NamingInput["scenario"])}
              >
                <option value="direct">{t.scenarioDirect}</option>
                <option value="recruiter">{t.scenarioRecruiter}</option>
                <option value="referral">{t.scenarioReferral}</option>
              </select>
            </div>
          </div>
        </div>
        <p className="rf-hint rf-hint-space">{t.scenarioHint}</p>

        {/* The job title is a promised input of the tool, so it sits in the
            main card where a visitor can see and change it. Only the
            optional date and the employer-name variant live behind
            "More options". */}
        <div className="rf-field">
          <label className="rf-label" htmlFor={`${toolId}-jobtitle`}>
            {t.roleField}
          </label>
          <input
            id={`${toolId}-jobtitle`}
            className="rf-input"
            type="text"
            data-tool-input="jobtitle"
            placeholder={t.rolePlaceholder}
            value={input.jobtitle}
            onChange={(e) => set("jobtitle", e.target.value)}
          />
          <p className="rf-hint">{t.roleHint}</p>
        </div>

        <details
          className="rf-options"
          open={showOptions}
          onToggle={(e) => setShowOptions((e.currentTarget as HTMLDetailsElement).open)}
        >
          <summary className="rf-options-summary">{t.advancedLabel}</summary>
          <div className="rf-options-body">
            <div className="rf-field">
              <label className="rf-label" htmlFor={`${toolId}-date`}>
                {t.dateField}
              </label>
              <input
                id={`${toolId}-date`}
                className="rf-input"
                type="text"
                data-tool-input="date"
                inputMode="numeric"
                placeholder={t.datePlaceholder}
                value={input.date}
                onChange={(e) => set("date", e.target.value)}
              />
              <p className="rf-hint">{t.dateHint}</p>
            </div>

            {!isEmployer ? (
              <div className="rf-field">
                <label className="rf-label" htmlFor={`${toolId}-employername`}>
                  {t.employerField}
                </label>
                <input
                  id={`${toolId}-employername`}
                  ref={(el) => {
                    fieldRefs.current.employer = el;
                  }}
                  className="rf-input"
                  type="text"
                  data-tool-input="employername"
                  placeholder={t.employerPlaceholder}
                  value={input.employername}
                  onChange={(e) => set("employername", e.target.value)}
                />
                <p className="rf-hint">{t.employerHint}</p>
              </div>
            ) : null}
          </div>
        </details>

        <div className="rf-action-row">
          <button
            type="button"
            className="rf-primary"
            ref={buttonRef}
            onClick={run}
            data-jtbd-action="generate"
            data-tool-primary="true"
            data-tool-action="primary"
            data-shipsite-tool-action="generate"
            data-state={buttonState}
          >
            {isEmployer ? t.employerActionReady : t.actionReady}
          </button>
          <p className="rf-privacy">{t.privacyNote}</p>
        </div>

        {error ? (
          <p className="rf-error" role="alert" data-shipsite-tool-error="generate">
            <strong className="rf-error-mark" aria-hidden="true">!</strong>
            {error}
          </p>
        ) : null}
      </div>

      {shown ? (
        <div
          className="rf-card-results"
          data-state="success"
          data-tool-output={toolId}
        >
          <>
            <div className="rf-label-strip">
              <span className="rf-sample-tag" data-shipsite-sample>
                {sampleLoaded ? t.sampleNotice : t.sampleLabel}
              </span>
            </div>

            <div className="rf-result-row">
              <span className="rf-result-key">{t.resumeLabel}</span>
              <code className="rf-filename">{shown.resumeName}</code>
              <button
                type="button"
                className="rf-copy"
                onClick={() => copy("resume", shown.resumeName)}
                aria-label={`${t.copyOne} ${t.resumeLabel}`}
                data-shipsite-tool-control="copy-resume"
              >
                {copied && copied.key === "resume" ? (copied.ok ? "✓" : "!") : t.copyOne}
              </button>
            </div>

            <div className="rf-result-row">
              <span className="rf-result-key">{t.coverLabel}</span>
              <code className="rf-filename">{shown.coverName}</code>
              <button
                type="button"
                className="rf-copy"
                onClick={() => copy("cover", shown.coverName)}
                aria-label={`${t.copyOne} ${t.coverLabel}`}
                data-shipsite-tool-control="copy-cover"
              >
                {copied && copied.key === "cover" ? (copied.ok ? "✓" : "!") : t.copyOne}
              </button>
            </div>

            <div className="rf-ruler" aria-hidden="true">
              {Array.from({ length: NAME_LIMIT }, (_, i) => (
                <span key={i} className="rf-ruler-cell" data-over={shown.length > i ? "" : undefined} />
              ))}
            </div>
            <p className="rf-length">
              <strong>{shown.length}</strong> / {NAME_LIMIT} {t.lengthLabel.toLowerCase()}
            </p>

            {shown.warnings.length > 0 ? (
              <ul className="rf-warnings">
                {shown.warnings.map((w) => (
                  <li key={w}>{w}</li>
                ))}
              </ul>
            ) : null}

            {shown.cleanup.length > 0 ? (
              <div className="rf-cleanup">
                <span className="rf-result-key">{t.cleanupLabel}</span>
                <ul className="rf-cleanup-list">
                  {shown.cleanup.map((c, i) => (
                    <li key={`${c.field}-${i}`}>{c.message}</li>
                  ))}
                </ul>
              </div>
            ) : null}

            <details className="rf-email">
              <summary className="rf-email-summary">{t.emailLabel}</summary>
              <pre className="rf-email-body">{shown.emailBody}</pre>
              <button
                type="button"
                className="rf-copy rf-copy-wide"
                onClick={() => copy("email", shown.emailBody)}
                aria-label={`${t.copyOne} ${t.emailLabel}`}
                data-shipsite-tool-control="copy-email"
              >
                {copied && copied.key === "email" ? (copied.ok ? "✓" : "!") : t.copyOne}
              </button>
            </details>

            <div className="rf-result-actions">
              <button
                type="button"
                className="rf-quiet"
                onClick={() => {
                  setInput({ ...defaultInput() });
                  setResult(null);
                  setError(null);
                  setSampleLoaded(false);
                  setCopied(null);
                }}
                data-shipsite-tool-control="start-over"
              >
                {t.startOver}
              </button>
            </div>
          </>
        </div>
      ) : null}

      </div>
      </div>

      {/* The worked example sits below the tool and its result, so the card
          above stays the one thing a visitor acts on first. It shows the
          names the sample produces before the button is pressed. It is a
          sibling of the tool surface, not a child: the tool's own frame ends
          with the card, so the example is the short answer that follows the
          tool rather than text inside it. */}
      <div className="rf-sample" data-shipsite-sample="resume-file-name-generator">
        <div className="rf-sample-text">
          <span className="rf-sample-tag">{t.sampleHeading}</span>
          <p className="rf-sample-caption">{t.sampleCaption}</p>
          <dl className="rf-sample-output" data-shipsite-sample-output>
            <div className="rf-sample-output-row">
              <dt>{t.resumeLabel}</dt>
              <dd>
                <code>{SAMPLE_RESULT.resumeName}</code>
              </dd>
            </div>
            <div className="rf-sample-output-row">
              <dt>{t.coverLabel}</dt>
              <dd>
                <code>{SAMPLE_RESULT.coverName}</code>
              </dd>
            </div>
          </dl>
        </div>
        <button
          type="button"
          className="rf-secondary rf-sample-button"
          onClick={loadSample}
          data-shipsite-tool-control="load-sample"
          data-shipsite-example
        >
          {t.sampleLoad}
        </button>
      </div>
    </>
  );
}

export default ResumeNamingTool;
