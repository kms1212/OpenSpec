# spec-driven

> The default workflow's artifacts: their order, their formats, and the change folder they produce.

`spec-driven` is OpenSpec's built-in default schema. [schema.yaml](../schema-yaml.md) defines the fields it sets.

## Artifacts

The workflow drafts four artifacts:

| Artifact | File | Purpose |
|---|---|---|
| [`proposal`](#proposalmd) | `proposal.md` | Why the change is needed |
| [`specs`](#delta-specs-specmd) | `specs/<capability-path>/spec.md`, one per capability | What behavior changes |
| [`design`](#designmd) | `design.md` | How to build it |
| [`tasks`](#tasksmd) | `tasks.md` | The implementation checklist |

## Drafting order

```text
             ┌─ specs ──┐
proposal ────┤          ├── tasks ── apply
             └─ design ─┘
```

Proposal comes first. Specs and design follow in either order, and tasks needs both. Implementation ([apply](#apply)) starts once `tasks.md` is in place.

Two artifacts can be skipped:

- **`design`**: when none of [its conditions](#designmd) apply, the agent leaves it out and drafts `tasks` anyway.
- **`specs`**: set [`skip_specs: true`](../../configuration/change-metadata.md#skip_specs) in the change's `.openspec.yaml`.

## Example change folder

A change named `add-user-auth`, with every artifact drafted and apply started:

```text
openspec/changes/add-user-auth/
├── .openspec.yaml      change metadata, written when the change is created
├── proposal.md
├── specs/
│   └── user-auth/
│       └── spec.md     one delta spec per capability
├── design.md
├── tasks.md
└── .openspec-done-when.md   Done When as it was when apply first ran
```

## proposal.md

Establishes why the change is needed.

### Structure

The template the agent receives as the output format ([templates/proposal.md](https://github.com/Fission-AI/OpenSpec/blob/main/schemas/spec-driven/templates/proposal.md)):

```md
# Proposal

## Purpose

<!-- What the user is ultimately trying to get, quoting the user's words. Whole referent: not narrowed to a phrase or example, not widened. -->

## Done When

<!-- The state in which the user would call this done, as results the user sees or uses. Not "tests pass". One list item per condition, each opening with its ID so tasks can name it. -->
- DW1: <!-- condition -->

## Existing Solutions

<!-- Standards, official docs, project precedent, libraries you looked for before choosing the approach: each with source (path:line or URL) and why used or not. -->

## Why

<!-- Explain the motivation for this change. What problem does this solve? Why now? -->

## What Changes

<!-- Describe what will change. Be specific about new capabilities, modifications, or removals. -->

## Capabilities

### New Capabilities
<!-- Capabilities being introduced. Name each capability for a cohesive system
     behavior that can own related requirements as the system evolves. Do not name
     implementation tasks or proposal sections. Avoid broad catch-all names. Use
     kebab-case for path segments you introduce (e.g., user-auth or identity/user-auth)
     that follow the project's existing spec organization. Each creates
     specs/<capability-path>/spec.md. -->
- `<capability-path>`: <brief description of what this capability covers>

### Modified Capabilities
<!-- Existing capabilities whose REQUIREMENTS are changing (not just implementation).
     Only list here if spec-level behavior changes. Each needs a delta spec file.
     Use the exact existing path under openspec/specs/. Leave empty if no requirement
     changes. A change with no capabilities at all (pure refactor, tooling, docs)
     must set `skip_specs: true` in its .openspec.yaml - openspec validate rejects
     a zero-delta change without that marker. Do not invent a requirement just to
     satisfy validation. -->
- `<existing-capability-path>`: <what requirement is changing>

## Impact

<!-- Affected code, APIs, dependencies, systems -->
```

### Instructions

The instruction sent to the agent when it drafts this artifact (from [schema.yaml](https://github.com/Fission-AI/OpenSpec/blob/main/schemas/spec-driven/schema.yaml)):

```md
Create the proposal document that establishes WHY this change is needed.

Every later judgment in this change (scope, design, what counts as done)
is made against the Purpose and Done When written here, not against
elements such as passing tests, a small diff, or the wording of a rule.

Sections:
- **Purpose**: What the user is ultimately trying to get, quoting the
  user's own words. Take what the words point to as a whole: do not
  narrow it to the literal phrase or an example, do not widen it, and do
  not turn an opinion or a question into an instruction. A metaphor maps
  to what it points to, not to one phrase of it.
- **Done When**: The state in which the user would say this is done,
  stated as results the user sees or uses. Running code against expected
  results, whatever it is called (test, scenario, example run, check
  script), is not a Done When condition; it can only be evidence for one.
  Write each condition as its own list item that opens with an ID (`- DW1: ...`,
  `- DW2: ...`), so tasks can name it instead of restating it.
- **Existing Solutions**: What you looked for before choosing an approach:
  standards, official documentation, the project's own precedent
  (existing modules, helpers, conventions), libraries - each with its
  source (`path:line` or URL) that you opened for this change, and why
  it is or is not used. A name or link written from memory without
  opening it is not a search result; leave it out until you have
  opened it. Do this
  search before writing the rest of the proposal; an approach chosen
  without it is not a proposal. Search in the order, and record what
  you found and the commands you used, as `qef:dev`'s
  「쓰기 전에 이미 있는 것을 찾는다」 says.
- **Why**: 1-2 sentences on the problem or opportunity. What problem does this solve? Why now?
- **What Changes**: Bullet list of changes. Be specific about new capabilities, modifications, or removals. Mark breaking changes with **BREAKING**.
- **Capabilities**: Identify which specs will be created or modified:
  - **New Capabilities**: List capabilities being introduced. Each becomes a new `specs/<capability-path>/spec.md`. Name each capability for a durable system behavior (for example, `user-auth`), not the work in this change (for example, `add-login-endpoint`). Choose a cohesive boundary that can own related requirements as the system evolves; avoid broad catch-all capabilities. Use kebab-case for path segments you introduce (e.g., `user-auth` or `identity/user-auth`) and follow the project's existing spec organization.
  - **Modified Capabilities**: List existing capabilities whose REQUIREMENTS are changing. Only include if spec-level behavior changes (not just implementation details). Each needs a delta spec file. Use the exact existing path under `openspec/specs/`. Leave empty if no requirement changes.
- **Impact**: Affected code, APIs, dependencies, or systems.

IMPORTANT: The Capabilities section is critical. It creates the contract between
proposal and specs phases. Research existing specs before filling this in:
run `openspec list --specs` for the project's capability inventory, then
`openspec show "<spec-id>" --type spec --json --no-scenarios` for any that
look related - that returns a capability's purpose and requirement texts
without pulling whole spec files into context. Append `--store "<id>"` to
both commands only for a registered standalone store, and keep `--type
spec`: a change and a spec sharing a name is otherwise an ambiguous-item
error. `openspec list` without `--specs` lists in-flight changes, not
specs - it never shows what the project already covers. Reuse an existing
capability's exact path instead of introducing a near-duplicate name.
The filtered read is only an overview. Before deciding what is already
covered or what should change, read each relevant spec in full, including
scenarios, with `openspec show "<spec-id>" --type spec` (same `--store` rule).
Each capability listed here will need a corresponding spec file.

Every change must either declare at least one capability (new or
modified) or explicitly opt out of specs: `openspec validate` rejects a
change with zero deltas unless the change's `.openspec.yaml` sets
`skip_specs: true`. Use `skip_specs: true` only when no spec-level
behavior changes (pure refactor, tooling, docs) - specs describe
behavior, so if behavior does not change, no spec should change either.
Do not invent a requirement just to satisfy validation.

Keep it concise (1-2 pages). Focus on the "why" not the "how" -
implementation details belong in design.md.

This is the foundation - specs, design, and tasks all build on this.
```

## Delta specs (spec.md)

Defines what behavior changes, with one delta spec per capability the proposal lists.

Each delta spec is the `spec.md` inside its capability folder. `openspec validate` and `openspec archive` reject delta sections written in any other file under `specs/`, such as `specs/user-auth.md`, because archive never merges them.

### Structure

The template the agent receives as the output format ([templates/spec.md](https://github.com/Fission-AI/OpenSpec/blob/main/schemas/spec-driven/templates/spec.md)):

```md
# Spec Delta

## Purpose
<!-- New capabilities only: one or two sentences (50+ characters) on what this capability is for. Delete this section for an existing capability. -->

## ADDED Requirements

### Requirement: <!-- requirement name -->
<!-- requirement text -->

#### Scenario: <!-- scenario name -->
- **WHEN** <!-- condition -->
- **THEN** <!-- expected outcome -->
```

### Instructions

The instruction sent to the agent when it drafts this artifact (from [schema.yaml](https://github.com/Fission-AI/OpenSpec/blob/main/schemas/spec-driven/schema.yaml)):

````md
Create specification files that define WHAT the system should do.

A spec is a behavior contract, not an implementation plan.

Good spec content:
- Observable behavior users or downstream systems rely on
- Inputs, outputs, and error conditions
- External constraints (security, privacy, reliability, compatibility)
- Scenarios of behavior the user can observe (WHEN/THEN)

Avoid in specs:
- Internal class/function names
- Library or framework choices
- Step-by-step implementation details
- Detailed execution plans (those belong in design.md or tasks.md)

Quick test: if the implementation can change without changing externally
visible behavior, it likely does not belong in the spec.

Create one spec file per capability listed in the proposal's Capabilities section.
`<capability-path>` is the spec directory relative to `specs/` (for example,
`user-auth` or `identity/user-auth`). Preserve the full path:
- New capabilities: use the exact path from the proposal at `specs/<capability-path>/spec.md`. Any path segment newly introduced in the proposal must be kebab-case. Follow the project's existing organization; do not add a new domain level when the project uses a flat layout.
- Modified capabilities: use the exact existing path from `openspec/specs/<capability-path>/` when creating the delta at `specs/<capability-path>/spec.md`. Run `openspec list --specs` to confirm that path before writing the delta, appending `--store "<id>"` only for a registered standalone store - a mistyped or invented path targets a capability that does not exist rather than the one you meant. Do not move or rename the capability.

Write the spec files one at a time, so the user sees progress and an
interrupted run keeps the files it already wrote:
- Before writing anything, compare the capabilities the proposal lists
  with the `specs/<capability-path>/spec.md` files that already exist,
  and start with the first capability that has no file. Do not rewrite
  an existing file unless the user asks you to.
- Before each file, say in one line which capability you are writing.
- Write each file as soon as you have drafted it. Do not plan every file
  before writing the first.
- Stop when every capability the proposal lists has its file.

There must be at least one spec file unless the change's `.openspec.yaml`
sets `skip_specs: true` (no spec-level behavior change) - `openspec validate`
rejects a zero-delta change without that marker. If the proposal lists no
capabilities and `skip_specs` is not set, revisit the proposal first.

Delta operations (use ## headers):
- **ADDED Requirements**: New capabilities
- **MODIFIED Requirements**: Changed behavior - MUST include full updated content
- **REMOVED Requirements**: Deprecated features - MUST include **Reason** and **Migration**
- **RENAMED Requirements**: Name changes only - use FROM:/TO: format

Format requirements:
- Each requirement: `### Requirement: <name>` followed by description
- Use SHALL/MUST for normative requirements (avoid should/may)
- Each scenario: `#### Scenario: <name>` with WHEN/THEN format
- **CRITICAL**: Scenarios MUST use exactly 4 hashtags (`####`). Using 3 hashtags or bullets will fail silently.
- Every requirement MUST have at least one scenario.
- Every scenario MUST have a WHEN/GIVEN step (its trigger) and a THEN step (its outcome). A scenario with only AND lines or plain prose still counts as a scenario, but `openspec validate` flags it as a warning: normal validation still passes, but `openspec validate --strict` fails on it.
- Keep each requirement's description (the text between `### Requirement:` and its first scenario) to 500 characters or fewer. `openspec validate` flags longer descriptions in ADDED requirements and in the main spec. This is a warning: normal validation still passes, but `openspec validate --strict` fails on it. When writing a new requirement, state one behavior per requirement: move examples and edge cases into scenarios, and split a requirement that covers several behaviors into separate `### Requirement:` blocks, each with its own scenarios. Under MODIFIED, keep the existing requirement block whole; never split, trim or rewrite existing text just to meet the length. Split an existing long requirement only when the user asks for it, in a change made for that purpose: under MODIFIED, keep its header and every scenario and cut its description down to one behavior without changing its meaning, then add each behavior you removed as its own ADDED requirement with its own scenarios.

New capabilities only: the delta spec's first section is `## Purpose` -
one or two sentences (50+ characters, or `openspec validate --strict`
reports it as too brief) describing what the capability is for. Archive
copies it into the main spec it creates; without it the new main spec is
left with a `TBD ... Update Purpose after archive` placeholder to fill in
by hand. Do NOT add `## Purpose` to a delta for an existing capability -
that spec already has one and the delta's is ignored. To change an
existing capability's Purpose - including a leftover `TBD` placeholder -
edit `<planningHome.root>/openspec/specs/<capability-path>/spec.md`
directly. `planningHome.root` comes from the `openspec instructions ...
--json` response. Always use it rather than a repo-relative path: it
resolves to the store whenever the change lives in one - whether that
came from `--store`, a project `store:` pointer, or a global default
store - and to the current repository otherwise. Do not try to work out
which case applies; the field already has.

MODIFIED requirements workflow:
1. Locate the existing requirement in `<planningHome.root>/openspec/specs/<capability-path>/spec.md` (the same store-aware root as above)
2. Copy the ENTIRE requirement block (from `### Requirement:` through all scenarios)
3. Paste under `## MODIFIED Requirements` and edit to reflect new behavior
4. Ensure header text matches exactly (whitespace-insensitive)

Common pitfall: Using MODIFIED with partial content loses detail at archive time.
If adding new concerns without changing existing behavior, use ADDED instead.

Example (a new capability, so its first section is `## Purpose`):
```
# Spec Delta

## Purpose

Lets users take their data out of the product in a portable format.

## ADDED Requirements

### Requirement: User can export data
The system SHALL allow users to export their data in CSV format.

#### Scenario: Successful export
- **WHEN** user clicks "Export" button
- **THEN** system downloads a CSV file with all user data

## REMOVED Requirements

### Requirement: Legacy export
**Reason**: Replaced by new export system
**Migration**: Use new export endpoint at /api/v2/export
```
````

## design.md

Explains how to implement the change. Drafted only when the change needs one.

### Structure

The template the agent receives as the output format ([templates/design.md](https://github.com/Fission-AI/OpenSpec/blob/main/schemas/spec-driven/templates/design.md)):

```md
# Design

## Cause and Its Reach

<!-- For a fix: the cause (not the symptom) and every place the same cause appears, by path. One structure covers them all; no exception path or workaround to keep the diff small. Omit for changes that are not fixes. -->

## Context

<!-- Current state and constraints that shape the approach. See proposal.md for motivation - don't restate it -->

## Goals / Non-Goals

**Goals:**
<!-- What this design aims to achieve -->

**Non-Goals:**
<!-- What is explicitly out of scope -->

## Decisions

<!-- Key design decisions with rationale and alternatives considered -->

## Risks / Trade-offs

<!-- Known risks and trade-offs -->
```

### Instructions

The instruction sent to the agent when it drafts this artifact (from [schema.yaml](https://github.com/Fission-AI/OpenSpec/blob/main/schemas/spec-driven/schema.yaml)):

```md
Create the design document that explains HOW to implement the change.

When to include design.md (create only if any apply):
- A fix to a defect (its cause and every place the cause reaches)
- Cross-cutting change (multiple services/modules) or new architectural pattern
- New external dependency or significant data model changes
- Security, performance, or migration complexity
- Ambiguity that benefits from technical decisions before coding

Sections:
- **Cause and Its Reach**: For a fix, the cause (not the symptom) and
  every place the same cause appears, by path. The design covers all of
  them with one structure. Do not add an exception path or workaround
  the user did not ask for; if the structure cannot carry a case, change
  the structure or ask the user. One exception becomes the precedent the
  next change copies. Behavior that must differ by kind is not an
  exception.
- **Context**: Only the current state and constraints needed to explain the approach. Reference the proposal for motivation instead of restating it (e.g., "See proposal.md - Why").
- **Goals / Non-Goals**: What this design achieves and explicitly excludes. Don't restate the proposal's scope - add only design-level boundaries.
- **Decisions**: Key technical choices with rationale (why X over Y?). Include alternatives considered for each decision.
- **Risks / Trade-offs**: Known limitations, things that could go wrong. Format: [Risk] → Mitigation
- **Migration Plan**: Steps to deploy, rollback strategy (if applicable)
- **Open Questions**: Unknowns that can safely be answered later without
  changing the specs, the approach, or the task breakdown. Omit if none.

Open questions are for genuinely deferrable unknowns, not decisions you
skipped. If a question would change the specs, the chosen approach, or
the task breakdown, resolve it now - ask the user instead of guessing.

When a decision is one of these, invoke the qef skill for it before
writing that decision, and record which of its questions the decision
answers:
- The cause of a defect and every place it reaches (Cause and Its Reach) → `qef:investigate`
- How strictly a value, structure or behavior is enforced, and which rules become lint or type-check settings → `qef:dev`
- Types, classes, enums, stored fields or columns → `qef:model`
- Tables, columns, relations, indexes, how a list is paged → `qef:db`
- Files, modules, packages, dependency direction, data flow, screen paths → `qef:layout`
- What a human-facing screen shows, its flow, input and wording → `qef:ux`; its appearance → `qef:ui`
- Structure of a web API or browser frontend → `qef:web`
- What a document for readers says, its terms, and how it uses headings, tables, figures and references → `qef:doc`

Focus on architecture and approach, not line-by-line implementation.
The proposal covers why and what; design covers how. Reference the
proposal for motivation and, once written, the specs for requirements -
if a section would only restate them, point to them instead.

Good design docs explain the "why" behind technical decisions.
```

## tasks.md

Breaks the implementation into checkable tasks. [apply](#apply) tracks progress here.

### Structure

The template the agent receives as the output format ([templates/tasks.md](https://github.com/Fission-AI/OpenSpec/blob/main/schemas/spec-driven/templates/tasks.md)):

```md
# Tasks

## 1. <!-- Task Group Name -->

- [ ] 1.1 <!-- Task description --> (<!-- Done When IDs it serves -->)
- [ ] 1.2 <!-- Task description --> (<!-- Done When IDs it serves -->)

## 2. <!-- Task Group Name -->

- [ ] 2.1 <!-- Task description --> (<!-- Done When IDs it serves -->)
- [ ] 2.2 <!-- Task description --> (<!-- Done When IDs it serves -->)
```

### Instructions

The instruction sent to the agent when it drafts this artifact (from [schema.yaml](https://github.com/Fission-AI/OpenSpec/blob/main/schemas/spec-driven/schema.yaml)):

````md
Create the task list that breaks down the implementation work.

Before writing tasks, check design.md for Open Questions. If any of them
would change what gets built, resolve them with the user first - do not
bake an unstated assumption into the task list.

**IMPORTANT: Follow the template below for tracked tasks.** The apply phase parses
checkbox format to track progress. A box holding only `x` counts as done,
upper or lower case and with any spacing, so `- [ x]` is done too. Every
other marker, including `- [~]`, `- [-]` and an empty `- []`, reads as
unfinished. A line with no checkbox is not tracked at all.

Guidelines:
- Group related tracked tasks under ## numbered headings
- Each tracked task MUST be a checkbox: `- [ ] X.Y Task description`
- Size tasks by the structure the design chose, not by how small a diff
  can be. A task does not add an exception path or workaround the user
  did not ask for, in code or in documents and generators.
- Order tasks by dependency (what must be done first?)
- Track implementation and verification work that can be completed before
  archive. If the requested workflow includes archive or work that requires
  this change to be archived, preserve those steps as plain bullets in an
  optional `## Workflow follow-up` section at the end of tasks.md. These
  bullets are reference information outside tracked task progress.
- Each task MUST state what done means for it: the behavior the specs
  require or a result the user sees (observable behavior, a delivered
  artifact, or the output of a command the user runs). Put it in that
  task's checkbox description. Do not make running tests, or the full
  suite, a task's completion condition. A test that checks the required
  behavior can be evidence for it, never the condition itself, and never
  one that pins internal structure; tests run only when their result
  would change what you do next, and the full suite runs once when the
  change is finished (`qef:testing`). Use a separate task only when it
  checks broader integration or system behavior that spans multiple
  implementation tasks.
- Each task names the Done When items in proposal.md it serves by their
  IDs, at the end of its description: `(DW1, DW3)`. Do not restate a
  Done When condition in a task. A task's done states that task's own
  result and never stands in for a Done When item with something weaker.
  `openspec validate` warns about a task that names no Done When ID or
  one the proposal does not have, and about a Done When ID no task names.
- Each task group MUST land the tests and documentation its own work
  calls for. Do NOT collect testing or documentation into a final group -
  when a late group first exercises work from an early one, the failures
  cascade back through every group in between and force rework. A group
  whose work calls for neither, such as scaffolding or dependency setup,
  carries neither. A final group is for integration checks only, not for
  the tests and docs an earlier group owed.

Example:
```
# Tasks

## 1. Setup

- [ ] 1.1 Create new module structure and verify expected files are present (DW1)
- [ ] 1.2 Add dependencies to package.json and verify package installation succeeds (DW1)

## 2. Core Implementation

- [ ] 2.1 Implement data export function; done when exporting a project writes the file the spec describes (DW1)
- [ ] 2.2 Add CSV formatting utilities; done when fields with commas, quotes and newlines come out quoted as the spec requires (DW2)
- [ ] 2.3 Document the export API in docs/export.md and verify the documented command runs as written (DW3)
```

When applicable, append workflow follow-up as plain bullets, for example:
```
## Workflow follow-up

- Archive the change after the project's review requirements are satisfied.
- Verify the archived result.
```

Reference specs for what needs to be built, design for how to build it.
````

## Apply

The handoff from planning to implementation. Apply is the phase that works through `tasks.md`, not an artifact.

- **Starts**: once `tasks.md` exists and lists at least one task.
- **Tracks**: the checkboxes in `tasks.md`. Checking them off is the progress record.
- **Records**: the first time `openspec instructions apply` runs without being blocked, it copies the proposal's Done When into `.openspec-done-when.md`. Later runs leave the file as it is, and `openspec validate` reports how Done When moved from it.
- **Ends**: every checkbox checked. OpenSpec then suggests archiving the change.

### Settings

The apply settings (from [schema.yaml](https://github.com/Fission-AI/OpenSpec/blob/main/schemas/spec-driven/schema.yaml)):

```yaml
apply:
  requires: [tasks]
  tracks: tasks.md
  # instruction: shown below
```

### Instructions

The instruction sent to the agent when implementation starts (from [schema.yaml](https://github.com/Fission-AI/OpenSpec/blob/main/schemas/spec-driven/schema.yaml)):

```md
Read context files, work through pending tasks, mark complete as you go.
Stop only for a decision the user must make: approving a proposal you
put forward, or work outside this change. When something blocks you,
find its cause (`qef:investigate`) and go on. When the next step is
clear from proposal.md, tasks.md, the commits and the working tree,
take it without offering choices.

While working through tasks, invoke the qef skill for each situation
before acting in it:
- Reading or writing code → `qef:dev`
- Writing, fixing or running a test, or a test fails → `qef:testing`
- Running a long command (build, full test, CI wait, server) → `qef:command`
- Looking for the cause of an error or unexpected behavior → `qef:investigate`
- Renaming, moving or replacing existing code, or bringing a lint rule, type check or other check into existing code → `qef:refactor`
- Writing a schema, a migration, or code that reads or writes the database → `qef:db`
- A change brings a language into the repository for the first time → that language's qef skill, its 「들일 때」 section
- A project with package.json or tsconfig.json → `qef:js-ts`
- A project with pyproject.toml, setup.py or requirements.txt → `qef:python`
- Writing or revising a document for readers (spec, manual, README, design doc, report) → `qef:doc`
- Writing or building a LaTeX document (.tex, .sty, .cls) → `qef:latex`
- Reading, writing or checking a Sail model (.sail, .sail_project) → `qef:sail`
- Handing work to a subagent or another session → `qef:delegate`
- Writing or changing rules, skills, agent instructions or memory → `qef:rules`
- Implementing a browser feature (dialog, popover, form, layout, animation, performance) → `modern-web-guidance`
- A decision listed for design.md comes up during work → that skill

Done When in proposal.md may be corrected while you work. Before saying
the change is done:
1. Run `openspec validate <change>`. Its INFO lines list each Done When
   item that changed, was added or was removed since apply first ran for
   this change, with the text it had then.
2. Hold each of those items against the user's words quoted in Purpose.
   Return each item those words do not support to its earlier text:
   restore a changed item, put back a removed one, drop an added one.
3. Report the Done When changes you keep to the user, each with the
   words in Purpose that support it.
4. Check each Done When item against what was actually built and state
   the evidence for each. Passing tests alone do not make it done.
A defect you find on the way is fixed, not just reported.
```

## schema.yaml

The complete [schema.yaml](https://github.com/Fission-AI/OpenSpec/blob/main/schemas/spec-driven/schema.yaml), with instruction bodies elided. Each is shown in full in its section above.

```yaml
name: spec-driven
version: 1
description: qef - OpenSpec workflow judged by purpose, not by elements - proposal → specs → design → tasks
artifacts:
  - id: proposal
    generates: proposal.md
    description: Initial proposal document outlining the change
    template: proposal.md
    # instruction: shown in full under proposal.md above
    requires: []

  - id: specs
    generates: "specs/**/*.md"
    description: Detailed specifications for the change
    template: spec.md
    # instruction: shown in full under Delta specs above
    requires:
      - proposal

  - id: design
    generates: design.md
    description: Technical design document with implementation details
    template: design.md
    # instruction: shown in full under design.md above
    requires:
      - proposal

  - id: tasks
    generates: tasks.md
    description: Implementation checklist with trackable tasks
    template: tasks.md
    # instruction: shown in full under tasks.md above
    requires:
      - specs
      - design

apply:
  requires: [tasks]
  tracks: tasks.md
  # instruction: shown in full under Apply above
```
