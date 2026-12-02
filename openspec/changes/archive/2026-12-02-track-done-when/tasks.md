# Tasks

## 1. Done When ID checks

- [x] 1.1 Move `usesBuiltInSpecDrivenSchema` into `src/utils/change-metadata.ts`
      and call it from the validator; done when task-numbering warnings appear
      for the same changes as before (DW2, DW3)
- [x] 1.2 Add `src/core/validation/done-when.ts` reading the Done When section
      into items with ID and line, and returning the ID findings; done when
      each case in the `cli-validate` ID requirement yields its finding and a
      proposal without Done When yields none (DW2)
- [x] 1.3 Call the ID checks from `collectTaskFileIssues` as warnings; done when
      `openspec validate <change>` on a fixture shows each warning with its file
      and line, and the cases are covered by tests through `Validator` (DW2)

## 2. Done When baseline

- [x] 2.1 Write `.openspec-done-when.md` from `applyInstructionsCommand` when
      apply is not blocked, without replacing an existing file; done when the
      first run writes it, a second run after editing the proposal leaves it,
      and a blocked run writes nothing, with tests for the three (DW3)
- [x] 2.2 Compare the baseline with the proposal in change validation and report
      changed, added and removed items as INFO; done when the scenarios in the
      `cli-validate` baseline requirement hold in tests and `--strict` still
      passes with only these findings (DW4)

## 3. Schema instructions and reference

- [x] 3.1 Number Done When items `DW<n>:` in the proposal template and
      instruction, and make the tasks template and instruction name the IDs a
      task serves without restating them; done when `openspec instructions
      proposal` and `openspec instructions tasks` print the new wording and the
      task example names IDs (DW1)
- [x] 3.2 Put the baseline check order into the apply instruction's last
      paragraph; done when `openspec instructions apply` prints it with the
      comparison against the user's words in Purpose and the restore and
      report steps, and no general re-verify step (DW5)
- [x] 3.3 Quote the new instructions and templates on
      `docs-lab/reference/schemas/spec-driven/index.md`, mention the baseline
      file in its change-folder example, and update the template tests; done
      when the parity and propose tests hold the new text (DW1, DW5, DW6)

## 4. Integration

- [x] 4.1 Build and run the global `openspec` on a scratch project: a change
      with a missing ID, an unlinked task, and a Done When edited after
      `openspec instructions apply`; done when the output shows the warnings
      and the INFO lines from DW2 and DW4 and the baseline from DW3 (DW2, DW3,
      DW4, DW6)
- [x] 4.2 Run lint, typecheck and the full test suite once, and validate this
      repository's changes with `openspec validate --all --strict`; done when
      nothing fails that passed before this change (DW2, DW4, DW6)
      (`validate --all --strict` still fails on six main specs this change does
      not touch - ai-tool-paths, artifact-graph, cli-archive, cli-validate,
      cli-view, oh-my-pi-tool - for requirement text over 500 characters; the
      full suite's one failure, a second config warning from apply, was caused
      here and fixed)

## Workflow follow-up

- Archive the change after review.
