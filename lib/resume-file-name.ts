/**
 * The resume file name engine.
 *
 * Two tools share it:
 *  - resume-file-name-generator: the visitor's own name becomes a file name.
 *  - employer-specified-name: the employer's requested name is used word for word.
 *
 * Everything here runs in the visitor's browser: no input leaves the device.
 */

export type Separator = "hyphen" | "underscore" | "space";

export type Scenario = "direct" | "recruiter" | "referral";

export type NamingInput = {
  firstname: string;
  lastname: string;
  jobtitle: string;
  separator: Separator;
  date: string;
  scenario: Scenario;
  employername: string;
};

export type CleanupNote = {
  field: string;
  message: string;
};

export type NamingResult = {
  /** The file name the visitor saves their resume as, extension included. */
  resumeName: string;
  /** The matching cover letter file name. */
  coverName: string;
  /** A ready email body that names both attachments. */
  emailBody: string;
  /** The stem before the extension, in the chosen separator. */
  stem: string;
  /** Everything the engine changed on the way. Empty when nothing was touched. */
  cleanup: CleanupNote[];
  /** Plain-language notes the page shows under the result. Empty when nothing needs saying. */
  warnings: string[];
  /** True when the employer's requested name was used word for word. */
  usedEmployerName: boolean;
  /** The number of characters in the resume file name, extension included. */
  length: number;
  /** The soft limit an upload field usually enforces. */
  limit: number;
  /** True when the file name is longer than the limit. */
  overLimit: boolean;
};

export const NAME_LIMIT = 50;

/** The extension every generated name carries. */
export const EXTENSION = ".pdf";

/** Characters a file name cannot hold, plus the control range. */
const ILLEGAL = /[\\/:*?"<>|\u0000-\u001f]/g;

/** Version markers people leave in a draft title. They are removed, not renamed. */
const VERSION_MARKERS =
  /\b(?:final|finalcopy|finalv\d*|copy|copy\d*|v\d+(?:\.\d+)?|rev(?:ision)?\s*\d*|draft\d*)\b/gi;

/** Splits a free-text value into clean words: "Marketing Manager" -> ["Marketing", "Manager"]. */
function words(value: string): string[] {
  return value
    .replace(ILLEGAL, " ")
    .replace(/['’`]/g, "")
    .replace(/[^A-Za-z0-9À-ɏ]+/g, " ")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
}

function separatorChar(separator: Separator): string {
  if (separator === "underscore") return "_";
  if (separator === "space") return " ";
  return "-";
}

/**
 * Strips version markers from a job title and reports what was taken out.
 *
 * The note says a version marker was removed and how many were taken out, but
 * never repeats the marker text itself: the marker is what the visitor wants
 * gone, so writing it back into the result would put it on the screen again.
 */
function stripVersions(value: string, notes: CleanupNote[]): string {
  VERSION_MARKERS.lastIndex = 0;
  const found = value.match(VERSION_MARKERS);
  VERSION_MARKERS.lastIndex = 0;
  if (!found) return value;
  const cleaned = value.replace(VERSION_MARKERS, " ").replace(/\s+/g, " ").trim();
  const count = found.length;
  notes.push({
    field: "Job title",
    message: `Removed ${count === 1 ? "a version marker" : `${count} version markers`} from the job title.`
  });
  return cleaned;
}

/** Turns "2026" into "2026" and "2026-03-18" into "2026-03-18", dropping anything else. */
export function normalizeDate(value: string): string {
  const raw = value.trim().replace(/\s+/g, " ");
  if (!raw) return "";
  const digits = raw.replace(/[^0-9]/g, "");
  const match = raw.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})$/);
  if (match) {
    const [, year, month, day] = match;
    return `${year}-${month.padStart(2, "0")}-${day.padStart(2, "0")}`;
  }
  if (digits.length === 4) return digits;
  if (digits.length >= 8) {
    return `${digits.slice(0, 4)}-${digits.slice(4, 6)}-${digits.slice(6, 8)}`;
  }
  return "";
}

/** True when the value holds characters a file name cannot carry. */
export function illegalCharacters(value: string): string[] {
  const found = value.match(ILLEGAL);
  return found ? Array.from(new Set(found)) : [];
}

export function defaultInput(): NamingInput {
  return {
    firstname: "",
    lastname: "",
    jobtitle: "",
    separator: "hyphen",
    date: "",
    scenario: "direct",
    employername: ""
  };
}

/**
 * Builds the names from the visitor's input.
 *
 * The employer's requested name wins and is used word for word: no cleaning,
 * no added extension. An empty employer field falls back to the default
 * naming form, First-Last-Job-Title-Resume-Date.
 */
export function generateNames(input: NamingInput): NamingResult {
  const cleanup: CleanupNote[] = [];
  const sep = separatorChar(input.separator ?? "hyphen");
  const employerRaw = (input.employername ?? "").trim();

  if (employerRaw) {
    const resumeName = employerRaw;
    const coverName = resumeName.replace(/\.pdf$/i, "-Cover-Letter.pdf");
    return {
      resumeName,
      coverName,
      emailBody: emailFor(resumeName, coverName, input),
      stem: resumeName.replace(/\.pdf$/i, ""),
      cleanup,
      warnings: employerRaw.length > NAME_LIMIT
        ? [
            `The employer's name is ${employerRaw.length} characters, over the ${NAME_LIMIT} character limit. It is shown exactly as given.`
          ]
        : [],
      usedEmployerName: true,
      length: resumeName.length,
      limit: NAME_LIMIT,
      overLimit: resumeName.length > NAME_LIMIT
    };
  }

  const firstRaw = (input.firstname ?? "").trim();
  const lastRaw = (input.lastname ?? "").trim();
  const roleRaw = (input.jobtitle ?? "").trim();

  const first = words(firstRaw).join(" ");
  const last = words(lastRaw).join(" ");
  const role = stripVersions(words(roleRaw).join(" "), cleanup);

  if (firstRaw && first !== firstRaw) {
    cleanup.push({
      field: "First name",
      message: `Removed the characters a file name cannot hold from "${firstRaw}".`
    });
  }
  if (lastRaw && last !== lastRaw) {
    cleanup.push({
      field: "Last name",
      message: `Removed the characters a file name cannot hold from "${lastRaw}".`
    });
  }

  const date = normalizeDate(input.date ?? "");
  const dateRaw = (input.date ?? "").trim();
  if (dateRaw && !date) {
    cleanup.push({
      field: "Date",
      message: `Could not read "${dateRaw}" as a year or a date, so it was left out.`
    });
  }

  // Every space inside a value becomes the chosen separator, so "Marketing Manager"
  // reads "Marketing-Manager" and "Cover Letter" reads "Cover-Letter".
  const join = (parts: string[]): string =>
    parts
      .flatMap((part) => part.split(/\s+/))
      .filter(Boolean)
      .join(sep);

  let shortenedFrom = 0;

  const build = (kind: "Resume" | "Cover Letter"): string => {
    const head = join([first, last, role]);
    const withDate = join([head, kind, date]);
    const withDateLength = withDate.length + EXTENSION.length;
    if (withDateLength <= NAME_LIMIT) return `${withDate}${EXTENSION}`;

    // Too long: drop the date first, then trim the role from the end, keeping
    // the name readable and the "Resume"/"Cover Letter" word intact.
    const withoutDate = join([head, kind]);
    if (withoutDate.length + EXTENSION.length <= NAME_LIMIT) {
      shortenedFrom = Math.max(shortenedFrom, withDateLength);
      return `${withoutDate}${EXTENSION}`;
    }

    const roleWords = role.split(/\s+/).filter(Boolean);
    for (let i = roleWords.length; i >= 0; i -= 1) {
      const candidate = join([first, last, roleWords.slice(0, i).join(" "), kind]);
      if (candidate.length + EXTENSION.length <= NAME_LIMIT) {
        shortenedFrom = Math.max(shortenedFrom, withDateLength);
        return `${candidate}${EXTENSION}`;
      }
    }
    // Still too long with no role words: keep the first name and the kind word,
    // and cut the last name back until the whole name fits the limit.
    const trimmed = shortenLast(first, last, kind, sep);
    shortenedFrom = Math.max(shortenedFrom, withDateLength);
    return `${trimmed}${EXTENSION}`;
  };

  const resumeName = build("Resume");
  const coverName = build("Cover Letter");
  const warnings: string[] = [];
  if (shortenedFrom > 0) {
    warnings.push(
      `The full name would have been ${shortenedFrom} characters, over the ${NAME_LIMIT} character limit some systems use. It was shortened to ${resumeName.length} characters.`
    );
  }
  if (resumeName.length > NAME_LIMIT) {
    warnings.push(
      `This name is ${resumeName.length} characters, still over the ${NAME_LIMIT} character limit some systems use.`
    );
  }

  return {
    resumeName,
    coverName,
    emailBody: emailFor(resumeName, coverName, input),
    stem: resumeName.replace(/\.pdf$/i, ""),
    cleanup,
    warnings,
    usedEmployerName: false,
    length: resumeName.length,
    limit: NAME_LIMIT,
    overLimit: resumeName.length > NAME_LIMIT
  };
}

/**
 * The last resort for a name too long even without a job title: keep the first
 * name and the kind word ("Resume", "Cover Letter"), and cut the last name back
 * from the end until the whole file name fits the limit.
 */
function shortenLast(first: string, last: string, kind: string, sep: string): string {
  const kindWords = kind.split(/\s+/).filter(Boolean);
  const lastWords = last.split(/\s+/).filter(Boolean);
  // Try every prefix of the last name, longest first.
  for (let i = lastWords.length; i >= 1; i -= 1) {
    const candidate = [first, lastWords.slice(0, i).join(" "), ...kindWords]
      .filter(Boolean)
      .join(sep);
    if (candidate.length + EXTENSION.length <= NAME_LIMIT) return candidate;
  }
  // Even one letter of the last name does not fit: keep the first name and
  // the kind word only.
  const bare = [first, ...kindWords].filter(Boolean).join(sep);
  if (bare.length + EXTENSION.length <= NAME_LIMIT) return bare;
  // The first name alone with "Resume" is still too long: trim the first name.
  for (let i = first.length; i >= 1; i -= 1) {
    const candidate = [first.slice(0, i), ...kindWords].join(sep);
    if (candidate.length + EXTENSION.length <= NAME_LIMIT) return candidate;
  }
  return kindWords.join(sep);
}

function emailFor(resumeName: string, coverName: string, input: NamingInput): string {
  const full =
    [words(input.firstname ?? "").join(" "), words(input.lastname ?? "").join(" ")]
      .filter(Boolean)
      .join(" ") || "Your Name";
  const subject = `Resume - ${full}`;
  const body = `Hello,\n\nPlease find my resume attached as ${resumeName} and my cover letter as ${coverName}.`;
  return `Subject: ${subject}\n\n${body}\n\nBest regards,\n${full}`;
}

/** The sample the site's own pages show: a visible input and the names the engine makes from it. */
export const SAMPLE_INPUT: NamingInput = {
  firstname: "Jane",
  lastname: "Doe",
  jobtitle: "Marketing Manager",
  separator: "hyphen",
  date: "2026",
  scenario: "direct",
  employername: ""
};

export const SAMPLE_RESULT: NamingResult = generateNames(SAMPLE_INPUT);
