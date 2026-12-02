import { buildCodeFenceMask } from '../parsers/code-fence.js';
import { parseLocatedTaskLines } from '../../utils/task-progress.js';

/**
 * Reads the `## Done When` section of a `spec-driven` proposal and checks the
 * two things that keep it the bar a change is finished against:
 *
 * - every task names, by ID, the Done When items it serves, so a task cannot
 *   quietly restate an item in weaker words and become the bar instead;
 * - Done When as it is now, against the baseline `openspec instructions apply`
 *   recorded when implementation started, so an item rewritten on the way is
 *   shown to the agent before it says the change is done.
 *
 * Both checks only compare text. Whether a task's done is as strong as the
 * item it names, and whether a rewritten item is justified, are judgments the
 * apply instruction leaves with the agent.
 */

/** The file in a change folder that holds Done When as apply first saw it. */
export const DONE_WHEN_BASELINE_FILENAME = '.openspec-done-when.md';

export interface DoneWhenDocument {
  path: string;
  content: string;
}

export interface DoneWhenFinding {
  path: string;
  /** 1-based line, absent when the finding is about something no longer in the file. */
  line?: number;
  message: string;
}

export interface DoneWhenItem {
  /** `DW<n>` when the item opens with `DW<n>:`. */
  id?: string;
  /** The item's text after its ID, with whitespace collapsed. */
  text: string;
  /** 1-based line the item starts on. */
  line: number;
}

const DONE_WHEN_HEADER = /^ {0,3}##(?!#)[ \t]+Done When(?:[ \t]+#+)?[ \t]*$/i;
const TOP_LEVEL_HEADER = /^ {0,3}#{1,2}(?!#)[ \t]+/;
const TOP_LEVEL_LIST_ITEM = /^ ?(?:[-*+]|\d{1,9}[.)])[ \t]+(.*)$/;
const INDENTED = /^(?: {2,}|\t)/;
const ITEM_ID = /^(DW\d+):[ \t]*/;
const ID_REFERENCE = /\bDW\d+\b/g;
const HTML_COMMENT = /<!--[\s\S]*?(?:-->|$)/g;

interface SectionLines {
  /** Index in the document of the header line. */
  headerIndex: number;
  /** The section's body lines, fenced lines and HTML comments blanked. */
  body: string[];
}

function splitLines(content: string): string[] {
  return content.replace(/\r\n?/g, '\n').split('\n');
}

/**
 * The body of the `## Done When` section, or null when there is none. Fenced
 * lines are read out with the masker the other Markdown readers share, and
 * HTML comments - the template's placeholder is one - are blanked without
 * moving any line, so line numbers stay those of the file.
 */
function readSectionLines(content: string): SectionLines | null {
  const lines = splitLines(content);
  const fenced = buildCodeFenceMask(lines);
  const headerIndex = lines.findIndex(
    (line, index) => !fenced[index] && DONE_WHEN_HEADER.test(line)
  );
  if (headerIndex === -1) return null;

  const raw: string[] = [];
  for (let i = headerIndex + 1; i < lines.length; i++) {
    if (!fenced[i] && TOP_LEVEL_HEADER.test(lines[i])) break;
    raw.push(fenced[i] ? '' : lines[i]);
  }
  const body = raw
    .join('\n')
    .replace(HTML_COMMENT, (comment) => comment.replace(/[^\n]/g, ''))
    .split('\n');
  return { headerIndex, body };
}

function toItem(text: string, line: number): DoneWhenItem {
  const collapsed = text.replace(/\s+/g, ' ').trim();
  const id = collapsed.match(ITEM_ID);
  return id
    ? { id: id[1], text: collapsed.slice(id[0].length), line }
    : { text: collapsed, line };
}

/**
 * The items of the proposal's Done When, in order, or null when the proposal
 * has no Done When section.
 *
 * An item is a top-level list item - its marker indented less than the two
 * columns a nested list needs - with everything indented under it. Text in
 * the section that is not in a list - a paragraph of prose - is an item too,
 * one per paragraph, so a Done When written as prose is reported as having no
 * IDs rather than read as empty.
 */
export function readDoneWhenItems(content: string): DoneWhenItem[] | null {
  const section = readSectionLines(content);
  if (section === null) return null;

  const items: Array<{ parts: string[]; line: number; prose: boolean }> = [];
  let current: (typeof items)[number] | undefined;
  let afterBlank = false;

  section.body.forEach((line, offset) => {
    const lineNumber = section.headerIndex + offset + 2;
    if (!line.trim()) {
      afterBlank = true;
      return;
    }
    const listItem = line.match(TOP_LEVEL_LIST_ITEM);
    if (listItem) {
      current = { parts: [listItem[1]], line: lineNumber, prose: false };
      items.push(current);
    } else if (current && (!afterBlank || (!current.prose && INDENTED.test(line)))) {
      current.parts.push(line);
    } else {
      current = { parts: [line], line: lineNumber, prose: true };
      items.push(current);
    }
    afterBlank = false;
  });

  return items.map(({ parts, line }) => toItem(parts.join(' '), line));
}

/**
 * The Done When section as written, header included, for the baseline file:
 * the lines from `## Done When` up to the next heading of the same or a higher
 * level, with trailing blank lines dropped. Null when there is no section.
 */
export function extractDoneWhenSection(content: string): string | null {
  const lines = splitLines(content);
  const section = readSectionLines(content);
  if (section === null) return null;
  const end = section.headerIndex + 1 + section.body.length;
  return lines.slice(section.headerIndex, end).join('\n').trimEnd();
}

/** The baseline file's content for a Done When section. */
export function renderDoneWhenBaseline(section: string): string {
  return (
    '<!-- Done When as proposal.md stated it when `openspec instructions apply` first ran\n' +
    '     for this change. Written once and not updated: `openspec validate` reports how\n' +
    '     proposal.md has moved from it. -->\n\n' +
    `${section}\n`
  );
}

/**
 * Warnings for each break in the link between Done When and the tasks: an item
 * without an ID, an ID two items share, a task naming no ID, a task naming an
 * ID the proposal lacks, and an ID no task names. The last is a claim about
 * every task, so it is made only when there are tasks and all of them were
 * read. Nothing when the proposal has no Done When items.
 */
export function findDoneWhenLinkIssues(
  proposal: DoneWhenDocument,
  taskDocuments: readonly DoneWhenDocument[],
  options: { allTasksRead: boolean } = { allTasksRead: true }
): DoneWhenFinding[] {
  const items = readDoneWhenItems(proposal.content);
  if (items === null || items.length === 0) return [];

  const findings: DoneWhenFinding[] = [];
  const firstLineById = new Map<string, number>();
  for (const item of items) {
    if (item.id === undefined) {
      findings.push({
        path: proposal.path,
        line: item.line,
        message:
          'Done When item has no ID. Start it with "DW<n>: " so tasks can name it instead of restating it.',
      });
      continue;
    }
    const firstLine = firstLineById.get(item.id);
    if (firstLine !== undefined) {
      findings.push({
        path: proposal.path,
        line: item.line,
        message: `Done When ID "${item.id}" is used again; it was first used on line ${firstLine}. Give each item its own ID.`,
      });
    } else {
      firstLineById.set(item.id, item.line);
    }
  }

  const named = new Set<string>();
  let taskCount = 0;
  for (const document of taskDocuments) {
    for (const task of parseLocatedTaskLines(document.content.replace(/\r\n?/g, '\n'))) {
      taskCount++;
      const ids = [...new Set(task.description.match(ID_REFERENCE) ?? [])];
      if (ids.length === 0) {
        findings.push({
          path: document.path,
          line: task.line,
          message:
            'Task names no Done When ID. Name the Done When items it serves, such as "(DW1)", instead of restating them.',
        });
        continue;
      }
      for (const id of ids) {
        named.add(id);
        if (!firstLineById.has(id)) {
          findings.push({
            path: document.path,
            line: task.line,
            message: `Task names ${id}, which the Done When in ${proposal.path} does not have. Name an existing ID, or add the item to Done When.`,
          });
        }
      }
    }
  }

  if (taskCount > 0 && options.allTasksRead) {
    for (const [id, line] of firstLineById) {
      if (named.has(id)) continue;
      findings.push({
        path: proposal.path,
        line,
        message: `No task names Done When ${id}. Name it on the tasks that deliver it, or add those tasks.`,
      });
    }
  }

  return findings;
}

function describeItem(item: DoneWhenItem): string {
  return item.id === undefined ? 'A Done When item without an ID' : `Done When ${item.id}`;
}

/**
 * How the proposal's Done When moved from the baseline: each item changed,
 * added or removed, with the baseline and current text. Items pair by ID, and
 * an item without an ID pairs by its text, so editing one reads as removing
 * the old text and adding the new. Whitespace and wrapping do not count.
 */
export function findDoneWhenDrift(
  baseline: DoneWhenDocument,
  proposal: DoneWhenDocument
): DoneWhenFinding[] {
  const before = readDoneWhenItems(baseline.content) ?? [];
  const after = readDoneWhenItems(proposal.content) ?? [];
  const key = (item: DoneWhenItem): string => item.id ?? `text:${item.text}`;
  const beforeByKey = new Map(before.map((item) => [key(item), item]));
  const afterKeys = new Set(after.map(key));
  const since = `since apply started (baseline in ${baseline.path})`;
  const decide = (undo: string): string =>
    `Keep the change only if the user's words quoted in Purpose support it, and report it to the user with that ground; otherwise ${undo}.`;

  const findings: DoneWhenFinding[] = [];
  for (const item of after) {
    const old = beforeByKey.get(key(item));
    if (old === undefined) {
      findings.push({
        path: proposal.path,
        line: item.line,
        message: `${describeItem(item)} was added ${since}: "${item.text}". ${decide('remove it')}`,
      });
    } else if (old.text !== item.text) {
      findings.push({
        path: proposal.path,
        line: item.line,
        message: `${describeItem(item)} changed ${since}. Was: "${old.text}". Now: "${item.text}". ${decide('restore the baseline text')}`,
      });
    }
  }
  for (const item of before) {
    if (afterKeys.has(key(item))) continue;
    findings.push({
      path: proposal.path,
      message: `${describeItem(item)} was removed ${since}. Was: "${item.text}". ${decide('put it back')}`,
    });
  }
  return findings;
}
