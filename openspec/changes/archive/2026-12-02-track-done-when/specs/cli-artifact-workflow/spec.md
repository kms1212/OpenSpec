## ADDED Requirements

### Requirement: Apply instructions SHALL record the Done When baseline once

When `openspec instructions apply` runs for a change on the built-in `spec-driven` schema, apply is not blocked, and the proposal has a Done When section, the command SHALL copy that section into a baseline file in the change folder if the file does not exist yet. It SHALL NOT change an existing baseline, so the file keeps Done When as it was when implementation started.

#### Scenario: The first apply run records the baseline

- **GIVEN** a `spec-driven` change with tasks and a proposal with a Done When section
- **AND** no Done When baseline in the change folder
- **WHEN** the user runs `openspec instructions apply --change <id>`
- **THEN** the change folder holds a baseline with that Done When section

#### Scenario: A later run keeps the first baseline

- **GIVEN** a change whose Done When baseline was recorded
- **AND** whose proposal's Done When was edited after that
- **WHEN** the user runs `openspec instructions apply --change <id>` again
- **THEN** the baseline still holds the Done When from the first run

#### Scenario: A blocked apply records nothing

- **GIVEN** a `spec-driven` change whose tasks do not exist yet
- **WHEN** the user runs `openspec instructions apply --change <id>`
- **THEN** no baseline is written
