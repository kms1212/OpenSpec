import { describe, expect, it } from 'vitest';
import {
  findDoneWhenLinkIssues,
  readDoneWhenItems,
} from '../../src/core/validation/done-when.js';

const proposal = (doneWhen: string[]): { path: string; content: string } => ({
  path: 'proposal.md',
  content: ['# Proposal', '', '## Purpose', '', 'Why.', '', '## Done When', '', ...doneWhen, '', '## Why', '', 'Because.', ''].join(
    '\n'
  ),
});

const tasks = (lines: string[]): { path: string; content: string } => ({
  path: 'tasks.md',
  content: ['# Tasks', '', '## 1. Work', '', ...lines, ''].join('\n'),
});

// Line 9 is the first line under `## Done When` in `proposal()`.
const FIRST_ITEM_LINE = 9;

describe('readDoneWhenItems', () => {
  it('reads each top-level item with its ID, its text and the line it starts on', () => {
    const items = readDoneWhenItems(
      proposal([
        '- DW1: The export writes a CSV file',
        '  with a header row.',
        '- DW2: Fields with commas come out quoted.',
      ]).content
    );

    expect(items).toEqual([
      { id: 'DW1', text: 'The export writes a CSV file with a header row.', line: FIRST_ITEM_LINE },
      { id: 'DW2', text: 'Fields with commas come out quoted.', line: FIRST_ITEM_LINE + 2 },
    ]);
  });

  it('keeps a nested list and an indented paragraph inside their item', () => {
    const items = readDoneWhenItems(
      proposal(['- DW1: Both formats work:', '  - CSV', '  - JSON', '', '  Each opens in a spreadsheet.']).content
    );

    expect(items).toEqual([
      {
        id: 'DW1',
        text: 'Both formats work: - CSV - JSON Each opens in a spreadsheet.',
        line: FIRST_ITEM_LINE,
      },
    ]);
  });

  it('reads a Done When written as prose as one item per paragraph, without IDs', () => {
    const items = readDoneWhenItems(
      proposal(['The export works', 'for every project.', '', 'Nobody has to edit the file by hand.']).content
    );

    expect(items).toEqual([
      { text: 'The export works for every project.', line: FIRST_ITEM_LINE },
      { text: 'Nobody has to edit the file by hand.', line: FIRST_ITEM_LINE + 3 },
    ]);
  });

  it('ignores the template placeholder comment and fenced examples', () => {
    const items = readDoneWhenItems(
      proposal([
        '<!-- The state in which the user would call this done. -->',
        '',
        '```',
        '- DW9: an example, not an item',
        '```',
        '- DW1: The real item.',
      ]).content
    );

    expect(items).toEqual([{ id: 'DW1', text: 'The real item.', line: FIRST_ITEM_LINE + 5 }]);
  });

  it('reads an empty list from a section holding only the placeholder', () => {
    expect(readDoneWhenItems(proposal(['<!-- placeholder -->']).content)).toEqual([]);
  });

  it('returns null when the proposal has no Done When section', () => {
    expect(readDoneWhenItems('# Proposal\n\n## Why\n\nBecause.\n')).toBeNull();
  });

  it('reports the same lines for a proposal saved with CRLF endings', () => {
    const lf = proposal(['- DW1: One.', '- DW2: Two.']).content;
    expect(readDoneWhenItems(lf.replace(/\n/g, '\r\n'))).toEqual(readDoneWhenItems(lf));
  });
});

describe('findDoneWhenLinkIssues', () => {
  it('reports nothing when every item has an ID and every ID and task are linked', () => {
    const issues = findDoneWhenLinkIssues(proposal(['- DW1: One.', '- DW2: Two.']), [
      tasks(['- [ ] 1.1 Build one (DW1)', '- [ ] 1.2 Build two (DW2, DW1)']),
    ]);

    expect(issues).toEqual([]);
  });

  it('reports an item without an ID at its line', () => {
    const issues = findDoneWhenLinkIssues(proposal(['- DW1: One.', '- Two, with no ID.']), [
      tasks(['- [ ] 1.1 Build one (DW1)']),
    ]);

    expect(issues).toEqual([
      expect.objectContaining({ path: 'proposal.md', line: FIRST_ITEM_LINE + 1, message: expect.stringContaining('has no ID') }),
    ]);
  });

  it('reports an ID used by a second item, naming the first', () => {
    const issues = findDoneWhenLinkIssues(proposal(['- DW1: One.', '- DW1: Two.']), [
      tasks(['- [ ] 1.1 Build (DW1)']),
    ]);

    expect(issues).toEqual([
      expect.objectContaining({
        path: 'proposal.md',
        line: FIRST_ITEM_LINE + 1,
        message: expect.stringContaining(`first used on line ${FIRST_ITEM_LINE}`),
      }),
    ]);
  });

  it('reports a task that names no ID and a task that names an unknown one', () => {
    const issues = findDoneWhenLinkIssues(proposal(['- DW1: One.']), [
      tasks(['- [ ] 1.1 Build one (DW1)', '- [ ] 1.2 Restates the condition in other words', '- [ ] 1.3 Build (DW9)']),
    ]);

    expect(issues).toEqual([
      expect.objectContaining({ path: 'tasks.md', line: 6, message: expect.stringContaining('names no Done When ID') }),
      expect.objectContaining({ path: 'tasks.md', line: 7, message: expect.stringContaining('DW9') }),
    ]);
  });

  it('reports an ID no task names', () => {
    const issues = findDoneWhenLinkIssues(proposal(['- DW1: One.', '- DW2: Two.']), [
      tasks(['- [ ] 1.1 Build one (DW1)']),
    ]);

    expect(issues).toEqual([
      expect.objectContaining({
        path: 'proposal.md',
        line: FIRST_ITEM_LINE + 1,
        message: expect.stringContaining('No task names Done When DW2'),
      }),
    ]);
  });

  it('counts an ID on the wrapped line of a task', () => {
    const issues = findDoneWhenLinkIssues(proposal(['- DW1: One.']), [
      tasks(['- [ ] 1.1 Build the first thing; done when it', '      writes the file (DW1)']),
    ]);

    expect(issues).toEqual([]);
  });

  it('does not claim an ID is unnamed while there are no tasks or a task file went unread', () => {
    const items = proposal(['- DW1: One.']);

    expect(findDoneWhenLinkIssues(items, [])).toEqual([]);
    expect(findDoneWhenLinkIssues(items, [tasks(['- [ ] 1.1 Build (DW2)'])], { allTasksRead: false })).toEqual([
      expect.objectContaining({ message: expect.stringContaining('DW2') }),
    ]);
  });

  it('reports nothing for a proposal without Done When or with only the placeholder', () => {
    const unlinked = [tasks(['- [ ] 1.1 Build'])];

    expect(findDoneWhenLinkIssues({ path: 'proposal.md', content: '# Proposal\n\n## Why\n\nx\n' }, unlinked)).toEqual([]);
    expect(findDoneWhenLinkIssues(proposal(['<!-- placeholder -->']), unlinked)).toEqual([]);
  });
});
