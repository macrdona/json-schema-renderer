---
name: unit-test-writer
description: Write unit tests for a class, file, or the current branch's changes by mapping every logical branch (if/else, switch/case, try/catch, loops, guard clauses) added or modified by the change in each public method, proposing a scenario plan for approval, then writing tests in a strict ClassTests/FunctionTests/Scenario structure with Arrange-Act-Assert, no comments, and exact mock-invocation verification. Scopes to what changed — does not add tests for pre-existing, untouched logic. Triggers when the user asks to write tests, add unit tests, add test coverage, or create test cases for a class/function/file.
---

# Test Writer

Writes tests in two passes: first map the logic and get the scenario list
approved, then write the tests. Never skip straight to writing code — a
scenario list agreed up front is what keeps the resulting tests from missing
branches or duplicating near-identical cases.

## 1. Determine what needs tests

- If the user named a file, class, or function, scope to that in full — every
  branch in it is fair game, changed or not.
- Otherwise default to the current branch's changes: diff against the base
  branch (e.g. `git diff <base>...`) and list the changed non-test files that
  contain logic. Skip pure data classes/DTOs/config with no branching.
- **Scope to the diff, not the file.** When working off a branch diff, only
  the methods the diff actually added or modified are in scope — a public
  method the diff never touched stays out, even if it looks under-tested or
  you notice it lacks coverage while you're in the file. Flag such gaps to
  the user as a side note if you want to, but don't fold them into this pass
  uninvited.
- If a file already has a test file, you'll be extending it — read the
  existing test file now (structure, naming, helpers already in use) so the
  new tests match rather than fork the conventions.

## 2. Map the logical flows the diff touched

Only public methods are direct test targets — a private/internal method is
never given its own test class; it's exercised only through the public
method(s) that call it. If a public method delegates into private helpers,
trace into those helpers too, since their branches still need coverage
through the public entry point.

Restrict this mapping to what the diff put in scope from step 1:

- A brand-new method is entirely in scope — every branch in it is new.
- A modified method is only in scope for the branches the diff added or
  changed (including a changed private helper it calls). Its pre-existing,
  untouched branches are not in scope for this pass, even while you're
  already looking at the method — don't backfill them.
- Reaching a changed branch may require driving the method through
  unchanged surrounding code (an untouched guard clause earlier in the
  method, say). That's normal Arrange/Act setup, not a new scenario — only
  the changed branch itself gets a Scenario.

For each in-scope branch, enumerate every distinct logical path:

- each `if` / `else if` / `else` branch
- each `switch` / `case`, including `default`
- each `try` / `catch` / `finally`, and each distinct exception type or
  condition that can be thrown
- each loop's boundary cases (zero, one, many iterations) when the loop
  count affects behavior
- each early return / guard clause
- each ternary / null-coalescing / optional-chaining branch

For each branch, note which injected collaborators (dependencies the class
takes in, typically mocked) are expected to be called on that path, with
what arguments, and which collaborators must *not* be called on that path.

Group branches that run the exact same code path and differ only in input
values — these become one parameterized test (`TestCase`/`Theory`/
`InlineData`/`@ParameterizedTest`/`parametrize` — whatever the target
framework calls it) instead of separate near-duplicate test methods. Branches
that take genuinely different code paths (e.g. the `catch` vs. the happy
path) stay as separate Scenario methods even if that means more methods.

## 3. Present the plan and wait for approval

Before writing any test code, show the user, per public method:

- the proposed `{Method}Tests` class name
- the Scenario list (one per distinct path, or one parameterized Scenario
  covering a named set of TestCases)
- for each Scenario, the one-line behavior it locks in and any mock
  call/no-call it verifies

Ask the user to approve, rename scenarios, or point out a missed branch.
Do not write test code until they give an explicit go-ahead.

## 4. Match the repo's existing test setup

Identify the test framework, mocking library, and assertion library already
used elsewhere in the repo and reuse them — don't introduce a second
framework alongside an established one. If no test project/framework exists
yet for this codebase, ask the user which to use before writing anything.

## 5. Write the tests

Structure, regardless of language, mirrors:

```
class ClassTests
{
    class MethodNameTests : ClassTests
    {
        [TestCase]
        void WhenInputIsEmpty_ShouldReturnNull() { ... }

        [TestCase]
        void WhenDependencyThrows_ShouldRethrowWrapped() { ... }
    }
}
```

(In frameworks without nested classes — Jest/Mocha, pytest, Go — reproduce
the same three-level grouping with that framework's equivalent: nested
`describe` blocks, a test class per method with shared setup via fixtures,
or a subtest name prefix.)

Rules that apply to every test, no exceptions:

- **`ClassTests` holds only setup that is identical for every method under
  test** — constructing the class under test and its collaborators. Anything
  that varies between scenarios does not belong there.
- **`{Method}Tests` inherits `ClassTests`** and holds nothing but the
  Scenario methods for that one method.
- **Name every Scenario `When{Condition}_Should{Outcome}()`** — the
  condition being set up, then the outcome being asserted. A parameterized
  Scenario names the shared shape (e.g.
  `WhenInputIsInvalid_ShouldReturnValidationError`) and lets its TestCases
  carry the varying data.
- **Every Scenario method is Arrange → Act → Assert**, in that order,
  separated by blank lines. No comments anywhere in the test code — not even
  `// Arrange` / `// Act` / `// Assert` labels; the statement order and
  grouping alone should make the structure obvious.
- **No comments, period** — not to label sections, not to explain a step.
- **Keep methods concise.** Each Scenario arranges only what it personally
  needs, inline in the method — don't rely on shared/global fixture state to
  supply values that differ per scenario.
- **Extract reusable arrange-time setup into private helper classes**
  (a builder/fixture/object-mother) when multiple Scenarios need the same
  non-trivial construction — but never extract assertions into a helper.
  Every assertion stays written out, declarative, inside the Scenario method
  it belongs to, so reading one method tells you exactly what it checks
  without following a call elsewhere.
- **Use parameterized TestCases** for scenarios that share one Act/Assert
  shape and differ only by input/expected-output data, instead of
  copy-pasting the method.
- **Mock/spy verification is exact, never loose:**
  - If a call is expected, verify it was invoked with the exact arguments
    that scenario expects — not an "any arguments" matcher.
  - If a collaborator must not be called at all on this path, verify it was
    never invoked with any arguments.
  - If a collaborator must not be called with a specific set of arguments
    but is still expected to be called with others, verify both separately:
    the disallowed arguments were never received, and the expected calls
    were received exactly as expected.

## 6. Run the tests and report real results

If a test runner is available in the repo, run the new/updated tests, fix
anything that fails to compile or run, and report the actual pass/fail
outcome — don't tell the user the tests pass without having run them.
