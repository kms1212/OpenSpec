# Proposal

## Purpose

An agent that misses a rule while planning writes the miss into tasks.md,
and the final Done When check then passes against those tasks instead of
against what the user asked for. In `bedrock-isa`'s archived change
`2026-12-01-prose-humanize-pass`, the proposal's Done When said every wrong
statement was fixed and listed in the record, task 3.2 restated it as
"what remains is in tasks or progress.md", and the weaker task became the
bar the change was finished against.

The user approved two remedies. First, tasks point to Done When by ID
instead of restating it, and `openspec validate` checks that link
deterministically. Second, Done When stays editable during implementation,
with a check before the end. In the user's words:

> done when 자체는 알아서 고칠 수 있되 끝내기 전 마지막에 한번 더 확인하고
> 판단을 의심해서 정당하지 않으면 원래대로 돌리도록 만드는 게 낫지 않음?
> 마지막으로 보고하고

(Done When itself may be fixed freely, but at the very end, check once more,
doubt the judgment, restore it if the change is not justified, and report at
the end.)

## Done When

- DW1: In a `spec-driven` change, the proposal template and instruction ask
  for each Done When item to start with a `DW<n>:` ID. The tasks template and
  instruction ask each task to name the Done When IDs it serves instead of
  restating them, and say that a task's done must not stand in for a Done When
  item with something weaker.
- DW2: `openspec validate <change>` on a `spec-driven` change shows a warning
  for each Done When item without an ID, each task that names no Done When ID,
  each task that names an ID the proposal does not have, and each Done When ID
  no task names. A change whose proposal has no Done When section shows none
  of these.
- DW3: The first `openspec instructions apply` run on a `spec-driven` change
  copies the proposal's Done When into a baseline file in the change folder.
  Later runs leave that file as it is.
- DW4: When the proposal's Done When differs from the baseline,
  `openspec validate <change>` lists each changed, added and removed item by
  ID with its old and new text. The list shows in the default output, and it
  does not make `--strict` fail.
- DW5: The apply instruction tells the agent what to do before it says the
  change is done: run `openspec validate`, hold each Done When item that moved
  from the baseline against the user's words quoted in Purpose, restore the
  items those words do not support, report the remaining changes and their
  grounds to the user, and then give evidence for each Done When item from
  what was built.
- DW6: The schema reference page quotes the new instructions and templates.
  The globally installed `openspec` command shows the behavior in DW2 to DW4.

## Existing Solutions

Searched with `grep -rn` over `src/`, `test/`, `schemas/` and
`openspec/changes/archive/` for task checks, Done When handling, issue levels
and change-folder files.

- `src/core/validation/task-numbering.ts` and its call in
  `collectTaskFileIssues` (`src/core/validation/validator.ts:594`): a pure
  module returns findings, and one call site maps them to warnings, only for a
  change on the built-in `spec-driven` schema. Used as the shape and the gate
  for the ID checks.
- `openspec/changes/archive/2026-10-19-warn-on-purpose-placeholder`: a
  warning-level check on Markdown prose that reads fences through
  `buildCodeFenceMask` (`src/core/parsers/code-fence.ts:50`). Used for how a
  section is read.
- `parseLocatedTaskLines` (`src/utils/task-progress.ts:126`): reads a task's
  whole wrapped paragraph with its line. Used so an ID on a wrapped line still
  counts.
- Issue levels (`src/core/validation/types.ts:1`, `createReport` in
  `validator.ts:1057`): `--strict` fails on warnings, not on INFO, and the
  validate command prints INFO in default output
  (`src/commands/validate.ts:390`). INFO already carries advisory findings
  such as "Archive would refuse this delta" (`validator.ts:1045`).
- Change metadata `.openspec.yaml` (`src/utils/change-metadata.ts:145`): its
  writer is for a new file only and drops unknown keys on rewrite, so it does
  not fit a section of Markdown written later. Not used.
- Archive moves the whole change folder (`moveDirectory`,
  `src/core/archive.ts:712`), so a file in the folder goes to the archive with
  it.
- Requirements traceability, where each work item names the requirement it
  satisfies, is the standard practice this follows (ISO/IEC/IEEE 29148,
  traceability). No library parses OpenSpec's proposal format; the
  repository's own parsers are used.

## Why

The Done When check at the end only works if the tasks did not weaken Done
When on the way, and nothing today connects the two or shows when Done When
itself was rewritten during implementation.

## What Changes

- The `spec-driven` proposal template and instruction number Done When items
  as `DW<n>:`. The tasks template and instruction reference them by ID.
- `openspec validate` warns about Done When items without IDs and about tasks
  and Done When items that are not linked, on `spec-driven` changes.
- `openspec instructions apply` records the proposal's Done When the first
  time it runs for a `spec-driven` change.
- `openspec validate` reports, as INFO, how Done When moved from that record.
- The apply instruction's last paragraph tells the agent how to handle that
  report before it says the change is done.
- The schema reference page and the tests that quote the schema follow.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `cli-validate`: adds the Done When ID checks and the baseline comparison.
- `cli-artifact-workflow`: the apply instructions command records the Done
  When baseline.

## Impact

- **Affected code**: `src/core/validation/`, `src/commands/workflow/instructions.ts`,
  `src/utils/change-metadata.ts`, `schemas/spec-driven/`.
- **Affected behavior**: `openspec validate` on `spec-driven` changes shows new
  warnings and INFO lines; `--strict` fails on the warnings. Changes written
  before this have Done When items without IDs and get those warnings.
  `openspec instructions apply` writes one file into the change folder.
- **Docs**: `docs-lab/reference/schemas/spec-driven/index.md`.
