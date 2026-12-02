import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { promises as fs } from 'fs';
import path from 'path';
import { tmpdir } from 'os';
import { runCLI } from '../helpers/run-cli.js';

interface Issue {
  level: string;
  path: string;
  line?: number;
  message: string;
}

describe('openspec validate checks the link from tasks to Done When', () => {
  let projectDir: string;

  const write = async (relative: string, content: string) => {
    const file = path.join(projectDir, relative);
    await fs.mkdir(path.dirname(file), { recursive: true });
    await fs.writeFile(file, content, 'utf-8');
  };

  const validDelta = [
    '## ADDED Requirements',
    '',
    '### Requirement: Export SHALL write CSV',
    'The system SHALL write CSV.',
    '',
    '#### Scenario: Export',
    '- **WHEN** the user exports',
    '- **THEN** a CSV file is written',
    '',
  ].join('\n');

  const proposal = (doneWhen: string[]) =>
    ['# Proposal', '', '## Purpose', '', 'Export data.', '', '## Done When', '', ...doneWhen, '', '## Why', '', 'Users asked.', ''].join(
      '\n'
    );

  const writeChange = async (name: string, files: { proposal: string; tasks: string; metadata?: string }) => {
    await write(`openspec/changes/${name}/specs/export/spec.md`, validDelta);
    await write(`openspec/changes/${name}/proposal.md`, files.proposal);
    await write(`openspec/changes/${name}/tasks.md`, files.tasks);
    if (files.metadata) await write(`openspec/changes/${name}/.openspec.yaml`, files.metadata);
  };

  const validate = async (name: string, strict: boolean) => {
    const result = await runCLI(
      ['validate', '--type', 'change', name, '--json', ...(strict ? ['--strict'] : [])],
      { cwd: projectDir }
    );
    const report = JSON.parse(result.stdout);
    return { exitCode: result.exitCode, valid: report.items[0].valid as boolean, issues: report.items[0].issues as Issue[] };
  };

  const unlinkedTasks = ['## 1. Work', '', '- [ ] 1.1 Write the file (DW1)', '- [ ] 1.2 Quote the fields', '- [ ] 1.3 Check it (DW7)', ''].join(
    '\n'
  );

  beforeAll(async () => {
    projectDir = await fs.mkdtemp(path.join(tmpdir(), 'openspec-done-when-e2e-'));

    await writeChange('linked', {
      proposal: proposal(['- DW1: The export writes a CSV file.', '- DW2: Fields with commas come out quoted.']),
      tasks: ['## 1. Work', '', '- [ ] 1.1 Write the file (DW1)', '- [ ] 1.2 Quote the fields; done when', '      commas survive (DW2)', ''].join('\n'),
    });
    await writeChange('unlinked', {
      proposal: proposal(['- DW1: The export writes a CSV file.', '- Fields with commas come out quoted.', '- DW3: It runs offline.']),
      tasks: unlinkedTasks,
    });
    await writeChange('no-done-when', {
      proposal: '# Proposal\n\n## Why\n\nUsers asked.\n',
      tasks: unlinkedTasks,
    });

    await write(
      'openspec/schemas/own-schema/schema.yaml',
      [
        'name: own-schema',
        'version: 1',
        'description: a project schema with a proposal and tasks',
        'artifacts:',
        '  - id: proposal',
        '    generates: proposal.md',
        '    description: Proposal',
        '    template: proposal.md',
        '    requires: []',
        '  - id: tasks',
        '    generates: tasks.md',
        '    description: Tasks',
        '    template: tasks.md',
        '    requires: [proposal]',
        'apply:',
        '  requires: [tasks]',
        '  tracks: tasks.md',
        '',
      ].join('\n')
    );
    await write('openspec/schemas/own-schema/templates/proposal.md', '# Proposal\n');
    await write('openspec/schemas/own-schema/templates/tasks.md', '# Tasks\n');
    await writeChange('other-schema', {
      proposal: proposal(['- Fields with commas come out quoted.']),
      tasks: unlinkedTasks,
      metadata: 'schema: own-schema\n',
    });
  });

  afterAll(async () => {
    await fs.rm(projectDir, { recursive: true, force: true });
  });

  it('passes --strict when every item has an ID and tasks and IDs are linked', async () => {
    const { exitCode, issues } = await validate('linked', true);

    expect(issues).toEqual([]);
    expect(exitCode).toBe(0);
  });

  it('warns at each break with its file and line, valid by default and invalid under --strict', async () => {
    const lenient = await validate('unlinked', false);
    const strict = await validate('unlinked', true);

    expect(lenient.valid).toBe(true);
    expect(strict.valid).toBe(false);
    expect(lenient.issues).toEqual([
      expect.objectContaining({ level: 'WARNING', path: 'proposal.md', line: 10, message: expect.stringContaining('has no ID') }),
      expect.objectContaining({ level: 'WARNING', path: 'tasks.md', line: 4, message: expect.stringContaining('names no Done When ID') }),
      expect.objectContaining({ level: 'WARNING', path: 'tasks.md', line: 5, message: expect.stringContaining('DW7') }),
      expect.objectContaining({ level: 'WARNING', path: 'proposal.md', line: 11, message: expect.stringContaining('No task names Done When DW3') }),
    ]);
  });

  it('does not check a proposal without Done When', async () => {
    const { exitCode, issues } = await validate('no-done-when', true);

    expect(issues).toEqual([]);
    expect(exitCode).toBe(0);
  });

  it('does not check a change on another schema', async () => {
    const { issues } = await validate('other-schema', true);

    expect(issues.filter((issue) => /Done When/.test(issue.message))).toEqual([]);
  });
});

describe('openspec instructions apply records Done When and validate reports how it moved', () => {
  let projectDir: string;
  const changeDir = () => path.join(projectDir, 'openspec', 'changes', 'export');
  const baselinePath = () => path.join(changeDir(), '.openspec-done-when.md');

  const write = async (relative: string, content: string) => {
    const file = path.join(changeDir(), relative);
    await fs.mkdir(path.dirname(file), { recursive: true });
    await fs.writeFile(file, content, 'utf-8');
  };

  const proposal = (doneWhen: string[]) =>
    ['# Proposal', '', '## Purpose', '', 'Export data, "every wrong statement fixed".', '', '## Done When', '', ...doneWhen, '', '## Why', '', 'Users asked.', ''].join(
      '\n'
    );

  const original = ['- DW1: The export writes a CSV file.', '- DW2: Every wrong statement is fixed and listed in the record.'];

  beforeAll(async () => {
    projectDir = await fs.mkdtemp(path.join(tmpdir(), 'openspec-done-when-baseline-e2e-'));
    await write(
      'specs/export/spec.md',
      [
        '## ADDED Requirements',
        '',
        '### Requirement: Export SHALL write CSV',
        'The system SHALL write CSV.',
        '',
        '#### Scenario: Export',
        '- **WHEN** the user exports',
        '- **THEN** a CSV file is written',
        '',
      ].join('\n')
    );
    await write('proposal.md', proposal(original));
    await write('design.md', '# Design\n');
  });

  afterAll(async () => {
    await fs.rm(projectDir, { recursive: true, force: true });
  });

  const applyInstructions = () =>
    runCLI(['instructions', 'apply', '--change', 'export', '--json'], { cwd: projectDir });

  it('records nothing while apply is blocked on missing tasks', async () => {
    const result = await applyInstructions();

    expect(JSON.parse(result.stdout).state).toBe('blocked');
    await expect(fs.access(baselinePath())).rejects.toThrow();
  });

  it('records Done When on the first unblocked run and keeps it on later runs', async () => {
    await write('tasks.md', '## 1. Work\n\n- [ ] 1.1 Write the file (DW1)\n- [ ] 1.2 Fix and list (DW2)\n');

    expect((await applyInstructions()).exitCode).toBe(0);
    const first = await fs.readFile(baselinePath(), 'utf-8');
    expect(first).toContain(['## Done When', '', ...original].join('\n'));

    await write('proposal.md', proposal([original[0], '- DW2: What remains is in tasks.', '- DW3: It runs offline.']));
    await write('tasks.md', '## 1. Work\n\n- [ ] 1.1 Write the file (DW1)\n- [ ] 1.2 Fix and list (DW2)\n- [ ] 1.3 Offline (DW3)\n');
    expect((await applyInstructions()).exitCode).toBe(0);
    expect(await fs.readFile(baselinePath(), 'utf-8')).toBe(first);
  });

  it('reports the moved items as INFO with both texts, without failing --strict', async () => {
    const result = await runCLI(['validate', '--type', 'change', 'export', '--strict', '--json'], { cwd: projectDir });
    const item = JSON.parse(result.stdout).items[0];

    expect(result.exitCode).toBe(0);
    expect(item.valid).toBe(true);
    expect(item.issues).toEqual([
      expect.objectContaining({
        level: 'INFO',
        path: 'proposal.md',
        line: 10,
        message: expect.stringContaining(
          'Done When DW2 changed since apply started (baseline in .openspec-done-when.md). Was: "Every wrong statement is fixed and listed in the record.". Now: "What remains is in tasks.".'
        ),
      }),
      expect.objectContaining({
        level: 'INFO',
        path: 'proposal.md',
        line: 11,
        message: expect.stringContaining('Done When DW3 was added since apply started'),
      }),
    ]);
  });

  it('shows the report in the default text output', async () => {
    const result = await runCLI(['validate', '--type', 'change', 'export'], { cwd: projectDir });

    expect(result.exitCode).toBe(0);
    expect(result.stderr).toContain('[INFO] proposal.md: Done When DW2 changed since apply started');
  });
});
