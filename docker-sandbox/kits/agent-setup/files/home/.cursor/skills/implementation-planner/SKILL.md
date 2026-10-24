---
name: implementation-planner
description: Given acceptance criteria and an optional path to architecture docs, explore the codebase (knowledge graph first, then Grep/Read) to find the real files and line numbers, then write a short change plan a developer can skim to validate what will be modified. For each file it shows a file-name heading, a File path line, the line range, and a ```diff block; for new or sweeping changes it gives brief notes and only the key snippets instead. Does not write production code or tests. Triggers when the user asks for an implementation plan, a change plan, wants to "plan out" a feature or fix before coding, or asks how a set of acceptance criteria should be implemented.
---

# Implementation Planner

Produces a plan for quick validation: a developer reads it and can tell, file
by file, exactly what will change. It is not working code, and it contains no
tests. Keep it terse.

## 0. Get inputs

- Acceptance criteria are required. If the user hasn't given them, ask. Do
  not invent any.
- Architecture docs are optional. Ask once; if a path is given, read it before
  exploring, since it constrains which changes are valid.
- Resolve every question before drafting. If an ambiguity blocks a decision
  (which pattern to follow, which of two files to change, unclear scope), ask
  the user with AskUserQuestion and wait for the answer. The plan never
  contains open questions.

## 1. Find the real files and lines

Use the codebase knowledge graph (the `codebase-memory` skill, if available)
to locate the code each criterion touches: `search_graph` for symbols,
`trace_path` for callers affected by a change, `get_code_snippet` for current
source. If the graph is unavailable or doesn't cover a file, use Grep/Read
instead. Line numbers must come from the current source, never from memory or
guesswork. Prefer extending an existing pattern over introducing a parallel
one.

## 2. Write the plan

Follow [templates/implementation-plan-template.md](templates/implementation-plan-template.md).
One section per file, in a natural work order. Each section has:

- a heading that is just the file name (e.g. `## UserService.cs`), not the
  path
- a `File: ` line below the heading with the full path, then a `Lines: ` line
  with the line number/range being modified (or `new file`)
- a ```diff block with `+`/`-` lines, when the change is small enough to
  review as a diff
- otherwise (new file, or expansive changes), a note of a few lines plus only
  the important snippets (signatures, the key branch, the shape of a new
  class). Do not show a full implementation.

Rules:

- Every acceptance criterion must be covered by some file section. If one
  isn't, go back to step 1; do not leave a gap. Every file must exist for a
  reason tied to a criterion. Check this yourself; do not write AC references
  into the plan.
- Mention a caller or consumer only if the change breaks it (changed
  signature, new required field).
- No prose beyond what's needed to validate the change. No overview, no risks
  section, no restating the criteria, no coverage tags or matrix, and no
  "Open questions" section.
- No test files, and no production code beyond the snippets above.

## 3. Hand back the plan

Present the plan as the deliverable and stop. Do not implement any of it.
