---
name: codebase-query
description: Answer questions about this repository's own code and architecture using the codebase-memory-mcp knowledge graph, then write one answer with every claim cited to file:line. Triggers when the user asks "how does X work in our code", "how do we do Y", "where does this happen", "what calls Z", "what's the architecture of…", or names a file, function, class, or service in this repo. Not for questions about how a third-party library works — use the context7-research skill for those. If a question spans both (e.g. "how do we configure axios's retry logic here?"), use both skills and reconcile the findings.
---

# Codebase Query

Answers questions about this repo's structure and behavior by querying the
codebase-memory knowledge graph, verifying coverage, and falling back to
direct reads where the graph doesn't reach. Runs as a single session making
tool calls in sequence — no sub-agent fan-out.

## 1. Establish the question

- If the user gave a clear question, use it as-is.
- If the ask is vague ("look into the auth stuff"), ask one clarifying question
  to pin down what answer would satisfy them — don't start firing off tool
  calls against a guess.
- Restate the question back in one line before researching, so scope is
  explicit if the user wants to redirect it.

## 2. Check scope

Break the question into sub-questions and confirm each one is about this repo.

| Sub-question is about… | Do this |
|---|---|
| This repo's files, functions, classes, services, "our"/"this" code, "how do we…" | Research it here |
| A third-party package's API, config, version, or docs | Hand off to the **context7-research** skill |
| Both (how *we* use library X) | Research the local usage here; get the library side from **context7-research**; reconcile in the answer |
| General knowledge needing no grounding | Answer directly, no lookup |

## 3. Query the graph

Use the `codebase-memory-mcp` tools directly. If the `codebase-memory` skill is
available in this session, it has the full tool reference, query syntax, and
evidence-tier discipline — follow it. Minimum flow:

1. `list_projects` / `index_status` — confirm the repo is indexed. Run
   `index_repository` only if it isn't, or if a large external change needs
   immediate freshness.
2. `search_graph` to find the relevant symbols, then `trace_path` for
   callers/callees and `get_code_snippet` for exact source. Use `query_graph`
   or `get_architecture` for broader structural questions.
3. `check_index_coverage` for every file/path you're about to cite. If
   coverage is partial, read the reported missed ranges directly before
   relying on them.
4. Fall back to `search_code`/Grep/Read for literals, config, or non-code
   files the graph doesn't model.

Record, per finding: the claim, and its exact `file:line` source.

## 4. Answer

- Organize the answer around the question, not around which tool produced
  which fact.
- Cite every claim as `file:line`. A claim with no source is a guess — say so
  explicitly instead of presenting it as fact.
- If context7-research findings are also in play and they conflict with what
  the code does (e.g. the repo uses a deprecated API the library's current docs
  no longer describe), surface the conflict rather than silently picking one.
- If a sub-question couldn't be answered (repo not indexed, path not covered,
  symbol not found), say so plainly rather than filling the gap with a guess.