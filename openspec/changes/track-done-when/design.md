# Design

## Context

See proposal.md - Why. The pieces this builds on:

- `collectTaskFileIssues` (`src/core/validation/validator.ts`) already reads
  the change's tracked task files and runs `findTaskNumberingIssues` only when
  `usesBuiltInSpecDrivenSchema` says the change is on the package's own
  `spec-driven` schema. The Done When checks need the same task documents and
  the same gate.
- `applyInstructionsCommand` (`src/commands/workflow/instructions.ts`) is the
  command an agent runs when implementation starts; `generateApplyInstructions`
  under it is a pure generator that tests and other code call directly.
- `--strict` turns warnings into failures and ignores INFO; the validate
  command prints every level in its default output.

## Goals / Non-Goals

**Goals:**

- Make the link from each task to the Done When items it serves something a
  command checks, with no judgment in the check.
- Show the agent, before it says the change is done, exactly which Done When
  items moved since implementation started.

**Non-Goals:**

- Judging whether a task's done is as strong as the Done When item it names.
  That needs judgment; the apply instruction asks for it and the check only
  makes the link visible.
- Judging whether a Done When change is justified. The tool reports the
  change; the agent holds it against the user's words.
- Changing other schemas. Done When exists only in `spec-driven`.

## Decisions

### IDs open the item, and a task names them anywhere in its text

A Done When item is a top-level list item in the `## Done When` section. Its
ID is `DW<n>:` at the start of the item's text. A task names an ID by
containing the token `DW<n>` anywhere in its description, read as the whole
wrapped paragraph through `parseLocatedTaskLines`, so `(DW1, DW3)` at the end
of a wrapped task counts.

Text in the section that is not a list item (a paragraph of prose) counts as
an item without an ID, so a Done When written as prose is reported instead of
being skipped. HTML comments are removed first, because the template's
placeholder is one, and fenced lines are read out with `buildCodeFenceMask`.

*Alternative - only a trailing `(DW1, DW3)` counts:* stricter about where the
ID sits, but it rejects a task that names the ID mid-sentence, and the
position says nothing about whether the link holds.

### Duplicate IDs are reported

An ID that two items share makes a task's reference ambiguous and makes the
baseline comparison pair the wrong items. The check is part of what an ID
means, so it is reported with the other ID warnings.

### The ID checks are warnings, behind the task-numbering gate

They run from `collectTaskFileIssues` beside `findTaskNumberingIssues`, under
`usesBuiltInSpecDrivenSchema`, as warnings. A missing link is a defect in the
change's own documents that the author fixes in place, so `--strict` failing
on it is right, and the default run stays valid as it does for task
numbering. The "no task names this ID" check runs only when the change has at
least one task, so a change still in planning is not told its Done When is
unserved.

`usesBuiltInSpecDrivenSchema` moves from a private method of `Validator` to
`src/utils/change-metadata.ts`, because the apply command needs the same gate
for the baseline and one definition keeps the two from drifting.

### The baseline is a separate file: `.openspec-done-when.md`

The baseline is the `## Done When` section copied verbatim into
`.openspec-done-when.md` in the change folder, under one HTML comment saying
what wrote it. Both sides are read with the same parser, so the comparison
compares like with like.

*Alternative - a key in `.openspec.yaml`:* `writeChangeMetadata` is for a new
file only, and `ChangeMetadataSchema` drops unknown and `x-` keys on a
rewrite, so adding a key after creation means rewriting a file the user may
have edited. A Markdown section is also harder to read inside YAML.

The name starts with `.openspec` like `.openspec.yaml`, marking it as a file
the tool writes and the author does not edit. Archive moves the whole change
folder, so the baseline goes into the archive with the change and keeps the
record of what Done When was.

### The apply command writes the baseline, not the generator

`applyInstructionsCommand` writes the baseline after `generateApplyInstructions`
returns, when the state is not `blocked`, the change is on the built-in
`spec-driven` schema, and the proposal has a Done When section. The write uses
the `wx` flag, so an existing file is never replaced, even by two runs at
once. A blocked apply has not started implementation, so Done When can still
change as planning finishes.

*Alternative - write inside `generateApplyInstructions`:* every caller of a
generator, tests included, would write into change folders.

### Moved items are INFO, compared by ID

Items pair by ID; an item without an ID pairs by its text. Text is compared
with whitespace collapsed. A changed item is reported at its current line in
`proposal.md`, an added item at its line, and a removed item without a line.
The message quotes both texts and names the baseline file.

INFO is the level `validate` already uses for a finding the author must see
but that does not decide validity ("Archive would refuse this delta",
`validator.ts:1045`). A warning would fail `--strict` until the baseline is
edited, which defeats the baseline; ERROR would also block the default run.

## Risks / Trade-offs

- [Changes written before this have Done When items without IDs] → they get
  warnings, and `--strict` fails on them until IDs are added. That is the
  intended effect on a `spec-driven` change still in progress. Upstream-style
  changes with no Done When section get nothing.
- [A task mentions `DW3` in prose without serving it] → it counts as a link.
  The check proves the link exists, not that it is right; the apply
  instruction keeps the judgment with the agent.
- [Someone edits or deletes the baseline] → validation then compares against
  the edited file or reports nothing. The file is in the change folder under
  version control, so the edit is visible in the diff.

## Migration Plan

None. A change gets its baseline the next time `openspec instructions apply`
runs for it.
