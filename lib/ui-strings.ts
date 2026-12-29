/**
 * Every word this site's own code shows a visitor, by key.
 *
 * A client component never imports lib/site-config; the page passes
 * uiStringsFor(language) down as a prop.
 */
export type UiStrings = {
  tool: {
    /** The tool's own title, used as the frame label and the aria name. */
    title: string;
    /** The employer-specified variant of the tool. */
    employerTitle: string;

    firstField: string;
    firstPlaceholder: string;
    lastField: string;
    lastPlaceholder: string;
    roleField: string;
    roleHint: string;
    rolePlaceholder: string;

    employerField: string;
    employerHint: string;
    employerPlaceholder: string;

    separatorField: string;
    separatorHyphen: string;
    separatorUnderscore: string;
    separatorSpace: string;

    dateField: string;
    dateHint: string;
    datePlaceholder: string;

    scenarioField: string;
    scenarioHint: string;
    scenarioDirect: string;
    scenarioRecruiter: string;
    scenarioReferral: string;

    advancedLabel: string;

    actionReady: string;
    actionNotReady: string;
    employerActionReady: string;
    employerActionNotReady: string;

    resultEmpty: string;
    resumeLabel: string;
    coverLabel: string;
    emailLabel: string;
    emailSummary: string;
    lengthLabel: string;
    cleanupLabel: string;
    startOver: string;

    /** The worked example shown beside the tool. */
    sampleLabel: string;
    sampleLoad: string;
    sampleNotice: string;
    sampleHeading: string;
    sampleCaption: string;
    sampleOutputLabel: string;
    sampleResumeLabel: string;
    sampleCoverLabel: string;

    copyAll: string;
    copyOne: string;
    copied: string;
    copyFailed: string;

    privacyNote: string;
    error: string;
  };
  common: {
    backToTool: string;
  };
};

const strings: UiStrings = {
  tool: {
    title: "Resume file name generator",
    employerTitle: "Employer-specified file name",

    firstField: "First name",
    firstPlaceholder: "Jane",
    lastField: "Last name",
    lastPlaceholder: "Doe",
    roleField: "Job title",
    roleHint: "Optional. Added to the name when you are applying for a role.",
    rolePlaceholder: "Marketing Manager",

    employerField: "File name the employer asked for",
    employerHint: "Copy it word for word from the application email.",
    employerPlaceholder: "ACME-Marketing-Manager",

    separatorField: "Separator",
    separatorHyphen: "Hyphen (First-Last)",
    separatorUnderscore: "Underscore (First_Last)",
    separatorSpace: "Space (First Last)",

    dateField: "Date",
    dateHint: "Optional. Added as a year so a second version stands apart.",
    datePlaceholder: "2026",

    scenarioField: "Who you are sending it to",
    scenarioHint: "Changes only the email body that comes with the names.",
    scenarioDirect: "A company directly",
    scenarioRecruiter: "A recruiter or agency",
    scenarioReferral: "Someone referring you",

    advancedLabel: "More options",

    actionReady: "Generate my file names",
    actionNotReady: "Add your first and last name",
    employerActionReady: "Use the employer's file name",
    employerActionNotReady: "Add the name the employer asked for",

    resultEmpty: "Your names appear here.",
    resumeLabel: "Resume file name",
    coverLabel: "Cover letter file name",
    emailLabel: "Email body",
    emailSummary: "The email that goes with the names.",
    lengthLabel: "Length",
    cleanupLabel: "Changed in your answer",
    startOver: "Start over",

    sampleLabel: "Sample",
    sampleLoad: "Load this sample",
    sampleNotice: "Sample loaded. Edit any field to make it yours.",
    sampleHeading: "See a worked example",
    sampleCaption: "Jane Doe, Marketing Manager, hyphen format, 2026.",
    sampleOutputLabel: "What the sample gives you",
    sampleResumeLabel: "Resume",
    sampleCoverLabel: "Cover letter",

    copyAll: "Copy all three",
    copyOne: "Copy",
    copied: "Copied to the clipboard",
    copyFailed: "Copy failed. Select the text and copy it by hand.",

    privacyNote: "Runs in your browser. Nothing is uploaded.",
    error: "Something went wrong. Try again."
  },
  common: {
    backToTool: "Back to the generator"
  }
};

export function uiStringsFor(language: string): UiStrings {
  // One language on this site today; the lookup keeps the call site's shape ready for more.
  void language;
  return strings;
}

export default strings;
