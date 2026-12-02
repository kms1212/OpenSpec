## ADDED Requirements

### Requirement: Change validation SHALL report Done When items and tasks that are not linked by ID

For a change on the built-in `spec-driven` schema whose proposal has a Done When section with items, the `validate` command SHALL warn, naming the file and line, about each break in the link between Done When and tasks: an item without a `DW<n>:` ID, an ID two items share, a task naming no ID, a task naming an ID the proposal lacks, and an ID no task names when the change has tasks.

#### Scenario: Linked items and tasks pass

- **GIVEN** a `spec-driven` change whose Done When items are `DW1:` and `DW2:`
- **AND** whose tasks name `DW1` and `DW2` between them
- **WHEN** `openspec validate <change> --strict` runs
- **THEN** no Done When warning is reported

#### Scenario: An item without an ID is reported

- **GIVEN** a Done When item that does not open with `DW<n>:`
- **WHEN** `openspec validate <change>` runs
- **THEN** a warning names `proposal.md` and the item's line
- **AND** the change is still reported valid without `--strict`

#### Scenario: A shared ID is reported

- **GIVEN** two Done When items that both open with `DW1:`
- **WHEN** `openspec validate <change>` runs
- **THEN** a warning names the second item's line and the line that first used `DW1`

#### Scenario: A task that names no Done When ID is reported

- **GIVEN** a task whose text names no `DW<n>` ID
- **WHEN** `openspec validate <change>` runs
- **THEN** a warning names the task file and the task's line

#### Scenario: A task that names an unknown ID is reported

- **GIVEN** a task that names `DW9` while the proposal has no `DW9`
- **WHEN** `openspec validate <change>` runs
- **THEN** a warning names the task's line and the unknown ID

#### Scenario: A Done When ID no task names is reported

- **GIVEN** a change with tasks, none of which names `DW2`
- **WHEN** `openspec validate <change>` runs
- **THEN** a warning names `DW2` and its line in `proposal.md`

#### Scenario: An ID on a wrapped task line counts

- **GIVEN** a task whose description wraps, with `(DW1)` on its second line
- **WHEN** `openspec validate <change>` runs
- **THEN** the task counts as naming `DW1`

#### Scenario: A proposal without Done When is not checked

- **GIVEN** a `spec-driven` change whose proposal has no Done When section
- **WHEN** `openspec validate <change> --strict` runs
- **THEN** no Done When warning is reported

#### Scenario: Other schemas are not checked

- **GIVEN** a change on a schema other than the built-in `spec-driven`
- **WHEN** `openspec validate <change>` runs
- **THEN** no Done When warning is reported

### Requirement: Change validation SHALL report how Done When moved from its apply baseline

When a `spec-driven` change folder holds the Done When baseline from `openspec instructions apply`, the `validate` command SHALL report each Done When item changed, added or removed since then, by ID, with its baseline and current text, ignoring whitespace and line wrapping. These findings SHALL be INFO, shown by default and not affecting validity under `--strict`, because a Done When change can be justified.

#### Scenario: A changed item is reported with both texts

- **GIVEN** a baseline whose `DW2` reads "every wrong statement is fixed and listed in the record"
- **AND** a proposal whose `DW2` now reads "what remains is in tasks"
- **WHEN** `openspec validate <change>` runs
- **THEN** an INFO line names `DW2`, the baseline text and the current text
- **AND** the change is reported valid, also under `--strict` when nothing else is reported

#### Scenario: Added and removed items are reported

- **GIVEN** a baseline with `DW1` and `DW2`, and a proposal with `DW1` and `DW3`
- **WHEN** `openspec validate <change>` runs
- **THEN** an INFO line reports `DW2` as removed, with its baseline text
- **AND** an INFO line reports `DW3` as added, with its current text

#### Scenario: Rewrapping is not a change

- **GIVEN** a proposal whose `DW1` has the baseline's words wrapped onto different lines
- **WHEN** `openspec validate <change>` runs
- **THEN** no Done When change is reported

#### Scenario: No baseline, no comparison

- **GIVEN** a change folder without a Done When baseline
- **WHEN** `openspec validate <change>` runs
- **THEN** no Done When change is reported
